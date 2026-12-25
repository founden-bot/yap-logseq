export {
  addWord,
  applyWikilinks,
  applyWords,
  extractVaultWords,
  formatTimestamp,
  normalizeTexts,
  normalizeWords,
  polish,
  smartSpace,
  writeMine,
} from "./shared/text-processing";
export { hasActivePro, isFreeTrial, readLease, sendSignInCode, verifySignInCode, refreshAccount, getPlansUrl } from "./shared/account";
export { YAP_LINKS } from "./shared/types";
export type { CustomWord, SavedText, YapAccount } from "./shared/types";

import { formatTimestamp, normalizeTexts, normalizeWords } from "./shared/text-processing";
import type { CustomWord, SavedText } from "./shared/types";

/**
 * Parses Logseq plugin settings multiline custom-words text:
 *   Krstić = Kirstitsch
 *   PostgreSQL = post gres, postgres
 *   in2comp
 */
export function parseCustomWordsText(raw: string): CustomWord[] {
  const entries: CustomWord[] = [];
  for (const line of String(raw ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq >= 0) {
      const word = trimmed.slice(0, eq).trim();
      const heard = trimmed
        .slice(eq + 1)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (word) entries.push({ word, heard });
    } else {
      entries.push({ word: trimmed, heard: [] });
    }
  }
  return normalizeWords(entries);
}

/**
 * Parses Logseq plugin settings multiline voice templates text:
 *   meeting template => ## Notes | - Actions:
 */
export function parseSavedTextsText(raw: string): SavedText[] {
  const items: SavedText[] = [];
  for (const line of String(raw ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const sep = trimmed.indexOf("=>");
    if (sep < 0) continue;
    const name = trimmed.slice(0, sep).trim();
    const text = trimmed.slice(sep + 2).trim().replace(/\\n/g, "\n");
    if (name && text) items.push({ name, text });
  }
  return normalizeTexts(items);
}

/** Formats transcribed segments as Logseq child block lines. */
export function formatLogseqSegments(
  segments: Array<{ startSec: number; text: string }>,
  includeTimestamps: boolean,
  truncatedAtMinutes?: number | null
): string[] {
  const blocks: string[] = [];
  for (const seg of segments) {
    const clean = seg.text.trim();
    if (!clean) continue;
    blocks.push(includeTimestamps ? `**[${formatTimestamp(seg.startSec)}]** ${clean}` : clean);
  }
  if (truncatedAtMinutes) {
    blocks.push(
      `Stopped at ${truncatedAtMinutes} minutes (free limit). [Upgrade to Yap Pro](https://yapapp.cc/logseq?utm_source=logseq&utm_medium=plugin&utm_campaign=logseq-plugin&from=plugin#pro) and run 'Yap: Connect Pro account' to transcribe full-length recordings locally.`
    );
  }
  return blocks;
}
