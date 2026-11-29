# Kiro hooks — Ghost in the Prompt

- **On save of `scanner.js`:** run `node test-scanner.mjs` — the 36-case self-test must stay at 0 missed attacks / 0 false prompts.
- **On save of `app.js` / `index.html`:** open the page locally and check the scanner still renders and the Scan button works.
- **Before any commit:** verify `.kiro/` is NOT in `.gitignore` (Devpost disqualifies entries that hide it).
