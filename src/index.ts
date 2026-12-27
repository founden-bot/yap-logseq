import "@logseq/libs";
import { decodeAudioToMono16k, startMicRecording, type MicRecordingSession } from "./shared/audio";
import { LocalSpeechEngine, type SpeechProgress } from "./shared/speech-engine";
import { FREE_LIMITS, PRO_LIMITS, type ModelTier, type YapAccount } from "./shared/types";
import {
  applyWikilinks,
  extractVaultWords,
  formatLogseqSegments,
  formatTimestamp,
  getPlansUrl,
  hasActivePro,
  isFreeTrial,
  parseCustomWordsText,
  parseSavedTextsText,
  polish,
  refreshAccount,
  sendSignInCode,
  smartSpace,
  verifySignInCode,
  writeMine,
  YAP_LINKS,
} from "./core";

const STORAGE_ACCOUNT_KEY = "yap_logseq_account";
const DB_NAME = "yap_logseq_cache";
const DB_STORE = "binaries";

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DB_STORE)) {
        req.result.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIdbWasm(filename: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openCacheDb();
    return await new Promise<ArrayBuffer | null>((resolve) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const req = tx.objectStore(DB_STORE).get(filename);
      req.onsuccess = () => resolve(req.result instanceof ArrayBuffer ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function writeIdbWasm(filename: string, bytes: ArrayBuffer): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(bytes, filename);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Cache write is optional.
  }
}

function loadStoredAccount(): YapAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as YapAccount;
    return parsed && typeof parsed.token === "string" && /^[0-9a-f]{64}$/.test(parsed.token) ? parsed : null;
  } catch {
    return null;
  }
}

function saveStoredAccount(account: YapAccount | null): void {
  try {
    if (!account) localStorage.removeItem(STORAGE_ACCOUNT_KEY);
    else localStorage.setItem(STORAGE_ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    // Ignore storage errors.
  }
}

async function httpPost(url: string, body: Record<string, unknown>, token?: string) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  let json: Record<string, unknown> = {};
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    json = {};
  }
  return { status: res.status, json };
}

type RunState = "idle" | "recording" | "transcribing" | "preparing";

let state: RunState = "idle";
let recording: MicRecordingSession | null = null;
let targetBlockUuid: string | null = null;

const engine = new LocalSpeechEngine({
  readCachedWasm: readIdbWasm,
  writeCachedWasm: writeIdbWasm,
  downloadBinary: async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.arrayBuffer();
  },
});

function currentSettings() {
  const s = (logseq.settings ?? {}) as Record<string, unknown>;
  return {
    language: typeof s.language === "string" && s.language ? s.language : "en",
    modelTier: (s.modelTier === "tiny" || s.modelTier === "best" ? s.modelTier : "base") as ModelTier,
    removeFillers: s.removeFillers !== false,
    spokenPunctuation: s.spokenPunctuation === true,
    autoPunctuate: s.autoPunctuate !== false,
    useGraphTitles: s.useGraphTitles !== false,
    autoWikilinks: s.autoWikilinks === true,
    includeTimestamps: s.includeTimestamps !== false,
    customWordsRaw: typeof s.customWords === "string" ? s.customWords : "",
    savedTextsRaw: typeof s.savedTexts === "string" ? s.savedTexts : "",
    proEmail: typeof s.proEmail === "string" ? s.proEmail.trim() : "",
    proCode: typeof s.proCode === "string" ? s.proCode.replace(/\D/g, "") : "",
  };
}

async function getActivePro(): Promise<boolean> {
  let acc = loadStoredAccount();
  if (acc && Date.now() >= (acc.checkAgainAt || 0)) {
    acc = await refreshAccount(acc, httpPost);
    saveStoredAccount(acc);
  }
  return hasActivePro(acc);
}

async function collectGraphTitles(pro: boolean): Promise<{ words: ReturnType<typeof extractVaultWords>; titles: string[] }> {
  const cfg = currentSettings();
  if (!cfg.useGraphTitles) return { words: [], titles: [] };
  try {
    const pages = (await logseq.Editor.getAllPages()) ?? [];
    const names = pages
      // Logseq 2 keeps a page's own spelling in `title`, Logseq 1 in `originalName`; `name` is lower case in both.
      .map((p) => [(p as { title?: unknown })?.title, p?.originalName, p?.name].find((x) => typeof x === "string") as string | undefined)
      .map((x) => x ?? "")
      .filter(Boolean);
    const words = extractVaultWords(names, [], pro ? PRO_LIMITS.vaultWords : FREE_LIMITS.vaultWords);
    return { words, titles: words.map((w) => w.word) };
  } catch {
    return { words: [], titles: [] };
  }
}

async function processSpeechText(raw: string, language: string): Promise<string> {
  const cfg = currentSettings();
  const pro = await getActivePro();
  const cleaned = polish(raw, {
    language,
    applyCommands: cfg.spokenPunctuation,
    removeFillers: cfg.removeFillers,
    autoPunctuate: cfg.autoPunctuate,
  });
  if (!cleaned) return "";

  const customWords = parseCustomWordsText(cfg.customWordsRaw).slice(
    0,
    pro ? PRO_LIMITS.words : FREE_LIMITS.words
  );
  const savedTexts = parseSavedTextsText(cfg.savedTextsRaw).slice(
    0,
    pro ? PRO_LIMITS.savedTexts : FREE_LIMITS.savedTexts
  );
  const graph = await collectGraphTitles(pro);
  let text = writeMine(cleaned, { words: [...customWords, ...graph.words], texts: savedTexts });
  if (pro && cfg.autoWikilinks && graph.titles.length > 0) {
    text = applyWikilinks(text, graph.titles);
  }
  return text;
}

function updateToolbar(): void {
  const isRec = state === "recording";
  const color = isRec ? "#dc2626" : state === "idle" ? "currentColor" : "#2563eb";
  const title = isRec
    ? "Yap is listening (click to finish)"
    : state === "transcribing"
      ? "Yap is transcribing..."
      : "Yap: Start local voice dictation";
  logseq.App.registerUIItem("toolbar", {
    key: "yap-dictation-toolbar",
    template: `<a class="button" data-on-click="toggleYapDictation" title="${title}" style="color:${color};display:inline-flex;align-items:center;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg></a>`,
  });
}

async function insertIntoBlock(text: string, preferredUuid?: string | null): Promise<void> {
  const block =
    (preferredUuid ? await logseq.Editor.getBlock(preferredUuid) : null) ??
    (await logseq.Editor.getCurrentBlock());
  if (block) {
    const existing = block.content ?? "";
    const prevChar = existing.length > 0 ? existing.charAt(existing.length - 1) : "";
    const next = existing + smartSpace(prevChar, text);
    await logseq.Editor.updateBlock(block.uuid, next);
    return;
  }
  const page = await logseq.Editor.getCurrentPage();
  if (page) {
    await logseq.Editor.appendBlockInPage(page.uuid, text);
    return;
  }
  await navigator.clipboard?.writeText(text).catch(() => {});
  await logseq.UI.showMsg("Yap copied your dictation to the clipboard.", "success");
}

function onProgress(p: SpeechProgress): void {
  if (p.stage === "wasm") {
    void logseq.UI.showMsg("Yap: Downloading local speech runtime (once)...", "info");
  } else if (p.stage === "warming") {
    void logseq.UI.showMsg("Yap: Warming up local Whisper model...", "info");
  }
}

async function toggleDictation(): Promise<void> {
  if (state === "preparing" || state === "transcribing") {
    await logseq.UI.showMsg("Yap is processing speech. Please wait a moment.", "info");
    return;
  }

  if (state === "recording" && recording) {
    const session = recording;
    recording = null;
    state = "transcribing";
    updateToolbar();
    try {
      const recorded = await session.stop();
      if (!recorded || recorded.pcm.length < 4800) {
        await logseq.UI.showMsg("No speech detected.", "warning");
        return;
      }
      const cfg = currentSettings();
      const res = await engine.transcribe(recorded.pcm, cfg.language, cfg.modelTier, onProgress);
      const text = await processSpeechText(res.text, res.language);
      if (!text) {
        await logseq.UI.showMsg("No speech detected.", "warning");
        return;
      }
      await insertIntoBlock(text, targetBlockUuid);
    } catch (err) {
      await logseq.UI.showMsg(err instanceof Error ? err.message : "Dictation failed.", "error");
    } finally {
      targetBlockUuid = null;
      state = "idle";
      updateToolbar();
    }
    return;
  }

  const block = await logseq.Editor.getCurrentBlock();
  targetBlockUuid = block?.uuid ?? null;
  try {
    recording = await startMicRecording();
    state = "recording";
    updateToolbar();
    await logseq.UI.showMsg("Yap is listening. Click the mic icon again to finish.", "info");
  } catch (err) {
    targetBlockUuid = null;
    state = "idle";
    updateToolbar();
    await logseq.UI.showMsg(err instanceof Error ? err.message : "Could not open microphone.", "error");
  }
}

async function transcribePickedAudioFile(): Promise<void> {
  if (state !== "idle") {
    await logseq.UI.showMsg("Yap is busy. Finish current dictation first.", "warning");
    return;
  }
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "audio/*,.m4a,.mp3,.wav,.ogg,.webm,.flac";
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    state = "transcribing";
    updateToolbar();
    try {
      await logseq.UI.showMsg(`Yap: Transcribing ${file.name} locally...`, "info");
      const pro = await getActivePro();
      const maxMinutes = pro ? PRO_LIMITS.audioMinutes : FREE_LIMITS.audioMinutes;
      const cfg = currentSettings();
      const pcm = await decodeAudioToMono16k(await file.arrayBuffer());
      const { segments, language, truncated } = await engine.transcribeInSegments(
        pcm,
        cfg.language,
        cfg.modelTier,
        maxMinutes * 60,
        onProgress
      );
      const processed: Array<{ startSec: number; text: string }> = [];
      for (const seg of segments) {
        const clean = await processSpeechText(seg.text, language);
        if (clean) processed.push({ startSec: seg.startSec, text: clean });
      }
      const lines = formatLogseqSegments(processed, cfg.includeTimestamps, truncated ? maxMinutes : null);
      const current = await logseq.Editor.getCurrentBlock();
      const header = `Transcript: ${file.name} (${formatTimestamp(pcm.length / 16000)})`;
      if (current) {
        const parent = await logseq.Editor.insertBlock(current.uuid, header, { sibling: true });
        if (parent) {
          for (const line of lines) {
            await logseq.Editor.insertBlock(parent.uuid, line, { sibling: false });
          }
        }
      } else {
        const page = await logseq.Editor.getCurrentPage();
        if (page) {
          const parent = await logseq.Editor.appendBlockInPage(page.uuid, header);
          if (parent) {
            for (const line of lines) {
              await logseq.Editor.insertBlock(parent.uuid, line, { sibling: false });
            }
          }
        }
      }
      await logseq.UI.showMsg(
        truncated
          ? `Yap transcribed the first ${maxMinutes} minutes of ${file.name} (free limit). Run 'Yap: Upgrade to Yap Pro' for up to ${PRO_LIMITS.audioMinutes} minutes.`
          : `Yap finished transcribing ${file.name}.`,
        "success"
      );
    } catch (err) {
      await logseq.UI.showMsg(err instanceof Error ? err.message : "Audio transcription failed.", "error");
    } finally {
      state = "idle";
      updateToolbar();
    }
  };
  input.click();
}

async function openProPlans(): Promise<void> {
  const acc = loadStoredAccount();
  const url = await getPlansUrl(acc, YAP_LINKS.logseqProPage, httpPost, "logseq");
  try {
    await logseq.App.openExternalLink(url);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

async function refreshProStatus(): Promise<void> {
  const acc = loadStoredAccount();
  if (!acc) {
    await logseq.UI.showMsg(
      "Not signed in. Enter your email under Plugins > Yap settings and run 'Yap: Connect Pro account'.",
      "info"
    );
    return;
  }
  const updated = await refreshAccount(acc, httpPost);
  saveStoredAccount(updated);
  if (!updated) {
    await logseq.UI.showMsg("Session expired. Sign in again with 'Yap: Connect Pro account'.", "warning");
    return;
  }
  if (isFreeTrial(updated)) {
    await logseq.UI.showMsg(
      `Free trial active for ${updated.email}. Run 'Yap: Upgrade to Yap Pro' anytime to keep full limits.`,
      "success"
    );
  } else if (hasActivePro(updated)) {
    await logseq.UI.showMsg(
      `Yap Pro active for ${updated.email}: 1,000 custom words, 1,000 graph titles, [[page links]], and 240-min local audio.`,
      "success"
    );
  } else {
    await logseq.UI.showMsg(
      `Signed in as ${updated.email} (free tier). Run 'Yap: Upgrade to Yap Pro' to unlock Pro limits.`,
      "info"
    );
  }
}

async function signOutProAccount(): Promise<void> {
  saveStoredAccount(null);
  logseq.updateSettings({ proCode: "" });
  await logseq.UI.showMsg("Signed out of Yap Pro account. Live dictation remains free.", "info");
}

async function handleProSignInFromSettings(): Promise<void> {
  const cfg = currentSettings();
  if (!cfg.proEmail) {
    await logseq.UI.showMsg(
      "Enter your email under Plugins > Yap settings first, then run 'Yap: Connect Pro account'.",
      "info"
    );
    return;
  }
  if (cfg.proCode.length === 6) {
    try {
      const { account } = await verifySignInCode(cfg.proEmail, cfg.proCode, httpPost);
      saveStoredAccount(account);
      logseq.updateSettings({ proCode: "" });
      await logseq.UI.showMsg(
        isFreeTrial(account)
          ? `Signed in as ${account.email}. Your 7-day free trial is active. Run 'Yap: Upgrade to Yap Pro' anytime to keep Pro.`
          : hasActivePro(account)
            ? `Yap Pro active for ${account.email}.`
            : `Signed in as ${account.email}. Run 'Yap: Upgrade to Yap Pro' to unlock Pro limits.`,
        "success"
      );
    } catch (err) {
      await logseq.UI.showMsg(err instanceof Error ? err.message : "Could not verify code.", "error");
    }
  } else {
    try {
      await sendSignInCode(cfg.proEmail, httpPost);
      await logseq.UI.showMsg(`Sent 6-digit Yap sign-in code to ${cfg.proEmail}. Enter it in Yap Pro code setting.`, "info");
    } catch (err) {
      await logseq.UI.showMsg(err instanceof Error ? err.message : "Could not send sign-in code.", "error");
    }
  }
}

async function main() {
  logseq.useSettingsSchema([
    {
      key: "language",
      type: "enum",
      title: "Language",
      description: "English uses the faster English-only Whisper model. Auto-detect supports 99 languages.",
      enumChoices: ["en", "auto", "de", "es", "fr", "nl", "it", "pt", "pl", "uk", "ja", "ko", "zh"],
      default: "en",
    },
    {
      key: "modelTier",
      type: "enum",
      title: "Speech model",
      description:
        "base (77 MB) is the standard one. best (564 MB) gets far fewer words wrong, above all outside English, and needs a computer with a graphics chip. tiny (41 MB) is for older computers.",
      enumChoices: ["base", "best", "tiny"],
      default: "base",
    },
    {
      key: "removeFillers",
      type: "boolean",
      title: "Remove filler words",
      description: "Remove um, uh, and erm from English dictation.",
      default: true,
    },
    {
      key: "spokenPunctuation",
      type: "boolean",
      title: "Spoken punctuation commands",
      description: "Convert phrases like new paragraph, period, comma, and question mark in English.",
      default: false,
    },
    {
      key: "autoPunctuate",
      type: "boolean",
      title: "Automatic end punctuation",
      description: "Add a closing period when a dictated block finishes without punctuation.",
      default: true,
    },
    {
      key: "useGraphTitles",
      type: "boolean",
      title: "Spell graph page titles accurately",
      description: "Uses page titles from your Logseq graph (10 free, up to 1,000 with Yap Pro).",
      default: true,
    },
    {
      key: "autoWikilinks",
      type: "boolean",
      title: "Auto-link spoken page titles (Yap Pro)",
      description: "Wrap exact spoken mentions of your graph page titles in [[page links]].",
      default: false,
    },
    {
      key: "includeTimestamps",
      type: "boolean",
      title: "Include timestamps in audio transcripts",
      description: "Prefix each transcribed audio block with [MM:SS].",
      default: true,
    },
    {
      key: "customWords",
      type: "string",
      inputAs: "textarea",
      title: "Custom words (one per line: Correct = misheard1, misheard2)",
      description: "First 5 active free; up to 1,000 with Yap Pro. Kept locally.",
      default: "",
    },
    {
      key: "savedTexts",
      type: "string",
      inputAs: "textarea",
      title: "Voice templates (one per line: trigger phrase => inserted text)",
      description: "First 3 active free; up to 500 with Yap Pro. Use \\n for line breaks.",
      default: "",
    },
    {
      key: "proEmail",
      type: "string",
      title: "Optional Yap Pro email",
      description: "Dictation is free with no account. Enter your Yap email and run 'Yap: Connect Pro account' to sign in.",
      default: "",
    },
    {
      key: "proCode",
      type: "string",
      title: "Optional Yap Pro 6-digit code",
      description: "Enter the 6-digit code emailed to you, then run 'Yap: Connect Pro account'.",
      default: "",
    },
  ]);

  logseq.provideModel({
    toggleYapDictation: () => {
      void toggleDictation();
    },
  });

  updateToolbar();

  logseq.Editor.registerSlashCommand("Yap: Dictate into block", async () => {
    await toggleDictation();
  });

  logseq.Editor.registerSlashCommand("Yap: Transcribe audio file", async () => {
    await transcribePickedAudioFile();
  });

  logseq.App.registerCommandPalette(
    { key: "yap-toggle-dictation", label: "Yap: Start or stop voice dictation" },
    () => {
      void toggleDictation();
    }
  );

  logseq.App.registerCommandPalette(
    { key: "yap-transcribe-audio", label: "Yap: Transcribe audio file locally" },
    () => {
      void transcribePickedAudioFile();
    }
  );

  logseq.App.registerCommandPalette(
    { key: "yap-connect-pro", label: "Yap: Connect Pro account (send or verify code)" },
    () => {
      void handleProSignInFromSettings();
    }
  );

  logseq.App.registerCommandPalette(
    { key: "yap-refresh-pro", label: "Yap: Refresh Pro plan status" },
    () => {
      void refreshProStatus();
    }
  );

  logseq.App.registerCommandPalette(
    { key: "yap-upgrade-pro", label: "Yap: Upgrade to Yap Pro / View plans" },
    () => {
      void openProPlans();
    }
  );

  logseq.App.registerCommandPalette(
    { key: "yap-signout-pro", label: "Yap: Sign out of Pro account" },
    () => {
      void signOutProAccount();
    }
  );
}

logseq.ready(main).catch((err) => {
  console.error("Yap for Logseq failed to initialize:", err);
});
