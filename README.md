# VoiceKit by KIT Intellect

A proud product of KIT Intellect Consultant Services India Pvt. Ltd. · [kitintellect.com](https://kitintellect.com)

OpenKit is the development repository for the VoiceKit Windows pilot, based on [Opensky](https://github.com/saadkamal/opensky) 0.9.16 under the [MIT licence](LICENSE). Copyright 2026 Saad Kamal and Opensky contributors.

## KIT CEOs

Use `/ceos` for Hermes or `/team` for Teams Chat. VoiceKit opens the portal in the default browser. No credentials, drafts or screen content are passed in the link. Sign in through your normal employee account. The in-portal template panel is a separate KIT CEOs change.

## Working with VoiceKit

Open the bar with Ctrl+Space. Type `/kit` for the local template menu. Try `/minutes Review Friday. Riya owns testing.` Press Enter to preview, edit the prompt and press Enter again to submit it to your configured AI. Templates also cover /followup, /status, /tender, /marathi, /hindi, /qa and /handover.

Preview expansion runs locally. Submission uses the normal assistant, including its configured screen access. Draft-only wording is an instruction to the AI, not a technical restriction. Use approved providers and non-sensitive notes during the pilot. Review generated content and check every date and figure before sharing.

## Build on Windows x64

Use Node 24 (minimum Node 22.13) and the Windows build prerequisites in [upstream documentation](https://github.com/saadkamal/opensky#build-from-source). From a clean checkout run:

```powershell
node scripts/check-lockfile.js
npm ci
node --test test/voicekit.test.js
npm run voicekit:win
```

The Windows installer and portable ZIP go into dist. The pilot disables upstream app updates. No employee credentials, provider keys or organisation-wide permissions are bundled. Before deployment, sign with a KIT-owned certificate, verify the signature, and test install, microphone, cancellation, provider access, template preview and uninstall on a clean standard-user laptop. Upstream release scripts and download links are for Opensky only.
