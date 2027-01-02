# Yap for Logseq

> **2027 Offline Mac & Windows Dictation Resources:** [Download Yap (3 free days, no card)](https://yapapp.cc/download) · [Migrate Custom Words from Wispr Flow / Superwhisper / Dragon (/switch)](https://yapapp.cc/switch) · [2027 Switcher & 3-Year Cost Guide](https://founden-bot.github.io/dictation-switcher/) · [Writers & Journalists Offline Guide (Read the Docs)](https://offline-dictation-privacy-guide.readthedocs.io/en/latest/writers-journalists/) · [Team Lifetime Bundles](https://yapapp.cc/teams/lifetime)

Local on-device voice dictation and audio transcription inside Logseq blocks. Dictate straight into any block or transcribe `.m4a`, `.mp3`, `.wav`, `.ogg`, `.webm`, and `.flac` recordings into timestamped child blocks. Speech recognition runs on your own device with Whisper via WebAssembly: no OpenAI API key, no cloud audio upload, and full offline support after the one-time model download.

![Yap for Logseq preview](./preview.png)

## Features

- **Speech recognition on your own computer:** no audio is uploaded, and it works offline once the Whisper model is downloaded.
- **Native Logseq toolbar & slash commands:** Click the microphone icon in the top toolbar, type `/Yap: Dictate into block`, or use the Command Palette to dictate straight into your active block.
- **Offline audio file transcription:** Run `/Yap: Transcribe audio file` or **Yap: Transcribe audio file locally** to turn recordings into clean `[MM:SS]` timestamped child blocks.
- **Graph page-title spelling & custom words:** Reads page titles from your Logseq graph so names and project terms are spelled accurately when dictated, plus custom words (`Correct = misheard1, misheard2`) and voice templates (`trigger => inserted text`).
- **99 languages:** choose English, another language, or automatic detection. For anything but English choose the model `best` (564 MB, for computers with a graphics chip): it gets far fewer words wrong.

## Free features and optional Yap Pro account

- **Free (no account):** Unlimited live dictation into blocks, local audio transcription up to 60 minutes per file, up to 5 custom words, up to 10 graph page titles, and up to 3 voice templates.
- **Yap Pro (optional paid plan):** Unlocks up to 1,000 custom words, up to 1,000 graph page titles with optional `[[page link]]` auto-linking, up to 500 voice templates, full-length audio transcription (up to 240 minutes per file), and [Yap desktop and mobile apps](https://yapapp.cc/logseq#pro) for dictating into every app outside Logseq.

Run **Yap: Upgrade to Yap Pro / View plans**, **Yap: Connect Pro account**, or **Yap: Refresh Pro plan status** from the Logseq Command Palette.

## Installation

### From Logseq Marketplace
1. Open **Plugins > Marketplace** inside Logseq.
2. Search for **Yap** and click **Install**.

### Manual installation
1. Download `yap-logseq-1.0.3.zip` from [yapapp.cc/logseq](https://yapapp.cc/logseq) or the latest [GitHub Release](https://github.com/founden-bot/yap-logseq/releases).
2. Unzip it into a folder, enable **Developer mode** in Logseq Settings, and click **Load unpacked plugin**.

## Privacy and network disclosure

By default, loading Yap for Logseq makes **zero network requests**. Network access occurs only when you explicitly start your first dictation/transcription (downloading the SHA-256-verified ONNX WebAssembly binary from `yapapp.cc` with GitHub Releases fallback and pinned quantized Whisper model weights from Hugging Face into local IndexedDB/browser cache; zero remote JavaScript is fetched) or if you optionally sign in with a Yap Pro email and 6-digit code via `https://yapapp.cc`. No audio, transcripts, or graph contents are ever uploaded.

## Voice-to-Prompt Workflows & Team Lifetime Licences

- **Offline voice-to-prompt workflows & local Words packs (CC BY 4.0):** [yapapp.cc/workflows](https://yapapp.cc/workflows?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=workflows) and [founden-bot/offline-voice-coding-kit](https://github.com/founden-bot/offline-voice-coding-kit)
- **Multi-Seat Team Lifetime Bundles (pay once, zero renewals):** 3 seats ($267), 5 seats ($395), or 10 seats ($690) once on Stripe covering Logseq, Obsidian, Mac, Windows, iPhone, and Android at [yapapp.cc/teams/lifetime](https://yapapp.cc/teams/lifetime?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=teams) ([IT & privacy procurement kits](https://yapapp.cc/procurement?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=procurement)).

## Try Offline Now or Own Yap Pro Lifetime (No Subscription Required)

Built for Logseq thinkers & local-first writers who want speech recognition that never leaves their device:

- **Try local audio-to-text in your browser (zero install, zero upload):** [yapapp.cc/audio-to-text](https://yapapp.cc/audio-to-text?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=demo)
- **3-Year Offline vs Cloud Cost Calculator & Playbooks:** [Savings Calculator](https://yapapp.cc/calculator?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=calculator) · [Hands-Free & Privacy Playbooks](https://yapapp.cc/playbooks/rsi-accessibility-hands-free-dictation?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=playbook)
- **Zero-Login Stripe Checkout:** [Own Yap Pro Lifetime ($99 launch through Jan 7, regular $129 once)](https://yapapp.cc/pricing?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=lifetime#prepaid) or [Team Lifetime Packs (3/5/10 seats with VAT/EIN invoice)](https://yapapp.cc/teams/lifetime?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=teams#order)

## Real Product Walkthrough Demos (Apple Silicon Mac)

- **[Watch Demo 1 (57s MP4): Offline Voice Coding, Live Local Browser Transcription & 3-Year Savings Calculator](https://youtu.be/LyuFIJhJ3Yo) ([MP4 download](https://github.com/founden-bot/offline-voice-coding-kit/releases/download/v1.2.0/yap-offline-voice-coding-mac-demo.mp4))**
- **[Watch Demo 2 (60s MP4): Private Offline Dictation for Writers, Clinicians, HIPAA/GDPR Teams & Zero-Login Stripe Checkout](https://youtu.be/-yBC3hoR2hU) ([MP4 download](https://github.com/founden-bot/offline-voice-coding-kit/releases/download/v1.2.0/yap-private-mac-dictation-teams-demo.mp4))**


## Yap Pro & Switching from Cloud Dictation

- **Yap Pro (direct checkout, 10-day free trial):** [$49 first year ($6.90/month or $99 one-time Lifetime launch offer)](https://yapapp.cc/pricing?utm_source=logseq&utm_medium=plugin&utm_campaign=yap-logseq) unlocks extended Custom Words, 4-hour local audio transcription, and the native Mac, Windows, iPhone, and Android apps.
- **Switching from Wispr Flow, Superwhisper, MacWhisper, or Dragon?** [Convert your existing word list to `custom-words.json` in your browser](https://yapapp.cc/switch?utm_source=logseq&utm_medium=plugin&utm_campaign=yap-logseq) (100% client-side, zero upload).

## License

MIT. See [LICENSE](LICENSE).

- **Self-hosted Nextcloud & LibreOffice Writer:** [Yap for Nextcloud (AGPL-3.0, browser-local Whisper, zero GPU server)](https://yapapp.cc/nextcloud?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=nextcloud) ([Deutsch](https://yapapp.cc/de/nextcloud)) and [Yap for LibreOffice Writer (.oxt, MIT)](https://yapapp.cc/libreoffice?utm_source=github&utm_medium=readme&utm_campaign=yap-logseq&utm_content=libreoffice) ([Deutsch](https://yapapp.cc/de/libreoffice)).

## Official Storefronts & Browser Add-ons

- **Mac & Windows Desktop App + 2027 Custom Words Starter Kit (itch.io):** https://yapdictation.itch.io/yap-offline-dictation
- **Firefox Voice Typing Add-on (Free, 100% local):** https://addons.mozilla.org/en-US/firefox/addon/yap-voice-typing-dictation/
- **Firefox Audio to Text Add-on (Free, first 60 min/file local):** https://addons.mozilla.org/en-US/firefox/addon/audio-to-text-by-yap/
- **ONLYOFFICE Desktop & Docs Plugin (100% local):** https://founden-bot.github.io/yap-onlyoffice/
- **Yap Pro ($49 first year, $69/yr after, or $99 Lifetime):** https://yapapp.cc/pricing

## 2027 Desk Setup & Zero-Cloud Verification

- **Return-to-Work Mac & Windows Setup Hub:** [yapapp.cc/back-to-work](https://yapapp.cc/back-to-work) (role workflows for writers, clinicians, legal/consulting pros, and developers, custom hotkey configuration, and direct Stripe / Setapp / Mac App Store / Homebrew access).
- **Offline Audio Transcription & Airplane Mode Proof:** [yapapp.cc/offline-transcription](https://yapapp.cc/offline-transcription) (first 60 minutes per file free locally in your browser with zero cloud upload, verifiable in Airplane Mode, plus solo and multi-seat Team Lifetime licences).

## January 2027 Windows, Mac & Localized EUR/BRL Resources

- **Windows 10/11 offline dictation & Win+H / Voice Access fix guide:** https://yapapp.cc/windows-dictation-not-working (machine-readable catalog: https://yapapp.cc/windows-dictation.json)
- **Interactive Mac & Windows hotkey onboarding & conflict checker (Fn, Ctrl+Win, Right Alt, F9, ISO keyboards):** https://yapapp.cc/setup
- **Free zero-upload browser audio transcriber (60 min/file free, up to 2 GB, 99 languages):** https://yapapp.cc/audio-to-text (catalog: https://yapapp.cc/audio-to-text.json)
- **Privacy-first workflows:** https://yapapp.cc/engineers , https://yapapp.cc/executives , https://yapapp.cc/mac-dictation.json
- **Localized European & Brazilian Windows/Mac pages (direct EUR/BRL Stripe checkout, 10-day trial, Lifetime, 3/5-seat Team Lifetime):** [DE](https://yapapp.cc/de/windows) | [FR](https://yapapp.cc/fr/windows) | [NL](https://yapapp.cc/nl/windows) | [ES](https://yapapp.cc/es/windows) | [IT](https://yapapp.cc/it/windows) | [PT](https://yapapp.cc/pt/windows) | [Teams](https://yapapp.cc/teams/lifetime)
