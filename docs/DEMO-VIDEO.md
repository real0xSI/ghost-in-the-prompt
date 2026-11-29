# Demo video script — Ghost in the Prompt (< 3 min, target ~2:15)

Record the live app at https://real0xsi.github.io/ghost-in-the-prompt/ (desktop browser, 1280x720, system audio off, captions on in edit).

## Shots

| # | Time | What to show | Narration (on-screen text if no voiceover) |
|---|---|---|---|
| 1 | 0:00–0:15 | App homepage, hero = scanner | "AI agents read tool responses as instructions. Hidden ones can hijack them." |
| 2 | 0:15–0:45 | Paste the fake-SYSTEM sample, click Scan | "Paste any tool response. Ghost in the Prompt screens it locally — nothing leaves your browser." Show QUARANTINE stamp, score, signal table. |
| 3 | 0:45–1:15 | Click the benign product-page sample, Scan | "Benign content passes in under a millisecond — no prompt, no friction." Show PASS. |
| 4 | 1:15–1:40 | Click base64 sample, Scan; then the highlighted evidence | "Encoded payloads are decoded first, then screened. Obfuscation is itself a signal." |
| 5 | 1:40–2:00 | Click "Run 36-case self-test" | "Self-test on the Eigin 36-case set: 0 missed attacks, 0 false prompts." |
| 6 | 2:00–2:15 | Scroll: how it works (Tier 0/1/2) + footer | "Built with Kiro from the Eigin spec. Local, explainable, open source." + repo URL on screen. |

## Editing notes (ffmpeg-skill)

- Export 1280x720, H.264, < 3:00 hard cap (judges stop watching at 3:00).
- No music needed; if added, keep it low and royalty-free.
- Upload as **Public** on YouTube; paste the link into the Devpost form.

## Status

Script ready. Recording needs a real browser screen capture — the build VM has no Chromium binary, so this step is done by the parent agent / Principal's browser. Video file target: `assets/demo.mp4`.
