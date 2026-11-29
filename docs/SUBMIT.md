# Kiroween 2026 submission checklist — Ghost in the Prompt

Deadline: **Friday 4 Dec 2026, 14:00 PT** (= 17:00 EST = 05:00 WIB Sat 5 Dec). No extensions.

- [ ] App runs locally, all samples scan correctly
- [ ] 36-case self-test: 0 missed / 0 false (in-app + `node test-scanner.mjs`)
- [ ] Public GitHub repo `real0xSI/ghost-in-the-prompt` (MIT license, `.kiro/` at root, NOT in `.gitignore`)
- [ ] GitHub Pages live: https://real0xSI.github.io/ghost-in-the-prompt/
- [ ] Demo video < 3 min, public on YouTube (Principal publishes — needs his YouTube/Google account)
- [ ] Devpost draft: category Frankenstein + Best Startup Project bonus (Atlas, founder LinkedIn + atlas.is-a.si)
- [ ] Devpost description + Kiro-usage write-up (`docs/KIRO-USAGE.md`)
- [ ] Principal confirms → submit on Devpost (DO NOT submit without his confirmation)

## Blocked on Principal (only he can do these)

1. **Kiro login** — Kiro CLI is installed in the VM (kiro-cli 3.7.1), but Kiro logs in via AWS Builder ID (no API key). Principal must run `kiro-cli` once and complete the browser OAuth login with his AWS Builder ID, so Kiro can be used for the build session. The app was built with standard tools first so progress did not wait on this.
2. **GitHub repo creation under real0xSI** — if the API route fails, Principal creates the empty public repo `ghost-in-the-prompt` on github.com (1 minute) and Gorith pushes.
3. **YouTube upload** — demo video file will be ready in `assets/demo.mp4`; Principal uploads it as Public (or Unlisted → Public) on his YouTube and pastes the link.
4. **Devpost submit** — Principal confirms the draft, then submits (or tells Gorith to submit via his logged-in Devpost session).
