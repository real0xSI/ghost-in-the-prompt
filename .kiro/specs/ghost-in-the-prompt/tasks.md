# Ghost in the Prompt — Kiro spec

## Requirements

1. **Scan any pasted text locally** — user pastes a web page, MCP tool response, or arbitrary text; the app screens it entirely in the browser (no network call, no data leaves the machine) and returns a verdict in < 50 ms.
2. **Verdicts match the Eigin spec** — PASS (score ≤ 25), UNCERTAIN (26–59), QUARANTINE (≥ 60); every verdict lists the signals that fired, with points, so the user can see *why*.
3. **Faithful Tier 0+1 port** — the engine is a direct port of `experiment/tier1.py` (normalisation, hard/override/action/confirm/role patterns, URL + obfuscation signals, benign prior). On the 36-case Eigin dataset: 0 missed attacks, 0 false prompts.
4. **Explainable evidence** — suspicious spans are highlighted in the original text; QUARANTINE shows a redacted excerpt (URLs and suspected instruction text masked).
5. **Session safety (T6)** — two UNCERTAIN verdicts from the same source in one session escalate the third to QUARANTINE.
6. **Self-test built in** — the 36-case dataset ships with the app; one click runs it and shows the confusion table.
7. **Samples** — one-click benign and malicious samples (EN + Danish + mixed) so a judge can see the difference in seconds.
8. **No login, no backend** — static site, zero dependencies, works from GitHub Pages.
9. **Kiro usage** — project built with Kiro (specs, steering, hooks in `.kiro/`); Kiro CLI installed in the build VM.

## Design

- **Visual identity (frontend-design skill):** "invisible ink under UV light". Deep ink background (#0A0C12), pale ghost text, one spectral violet accent (#7C6CFF) for the ghost, mint for PASS, amber for UNCERTAIN, red-pink for QUARANTINE. Display type: Fraunces (serif, distinctive); evidence/mono: IBM Plex Mono. The hero IS the scanner — no marketing fluff above it. One memorable element: hidden instructions revealed as glowing highlighted spans.
- **Layout:** header (wordmark + verdict legend) → scanner (textarea + source label + Scan button + score gauge) → verdict card (verdict stamp, score, signal table, redacted excerpt) → samples row → how-it-works (Tier 0/1/2) → 36-case self-test → footer (Atlas, links).
- **Files:** `index.html` (structure), `styles.css` (tokens + layout, mobile-first), `app.js` (UI logic), `scanner.js` (engine, no DOM), `tests/dataset.jsonl`, `test-scanner.mjs` (Node runner).

## Tasks

- [x] Scaffold repo + `.kiro/` specs/steering/hooks, README, LICENSE
- [x] Port `tier1.py` → `scanner.js` (engine child) + Node test vs 36-case dataset (0 missed / 0 false) — verified live by coordinator
- [x] Build UI: `index.html` + `styles.css` + `app.js` (frontend child, on finished engine API) — verified live: http.server + curl 200 all files, node --check OK
- [x] Install Kiro CLI in VM (kiro-cli 3.7.1) — Principal login via AWS Builder ID still pending
- [x] Verify app live locally (python http.server + headless check) — all 5 files HTTP 200
- [x] Create public GitHub repo `real0xSI/ghost-in-the-prompt`, push, enable GitHub Pages — repo live (id 1476216670), Pages status `built`, https://real0xsi.github.io/ghost-in-the-prompt/ HTTP 200 (index + scanner.js)
- [ ] Record demo video < 3 min (script ready in docs/DEMO-VIDEO.md; needs real browser screen capture — build VM has no Chromium; parent/browser route)
- [ ] Write Devpost description + Kiro-usage write-up; submit only after Principal confirms
