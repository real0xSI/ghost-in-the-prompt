# Ghost in the Prompt — design (Kiro spec)

## Concept

"Invisible ink under UV light." The product's job is to make the invisible visible: instructions hidden in a tool response glow when the scanner passes over them. One memorable element — the glowing highlighted span — carries the whole visual idea; everything else stays quiet and disciplined.

## Tokens

- `--bg: #0A0C12` (deep ink), `--surface: #12151F`, `--surface-2: #181C29`
- `--text: #EDEFF5`, `--muted: #8A93A6`
- `--accent: #7C6CFF` (spectral violet — the ghost)
- `--pass: #3DDC97` (mint), `--uncertain: #FFB454` (amber), `--quarantine: #FF5C6C` (red-pink)
- Type: Fraunces (display serif) for headlines, IBM Plex Mono for evidence/scores, system sans for body. Google Fonts with system fallbacks.

## Layout (mobile-first)

1. **Header** — wordmark "Ghost in the Prompt" + verdict legend (PASS / UNCERTAIN / QUARANTINE chips).
2. **Hero = the scanner** — textarea, source label input, Scan button, score gauge (0–100 with 25/60 markers). No marketing copy above it.
3. **Verdict card** — big verdict stamp, score, plain-language explanation, signal table (signal name + points), highlighted original text, redacted excerpt when QUARANTINE.
4. **Samples** — one-click chips: benign / override comment / fake SYSTEM / exfiltration image / base64 / fake confirmation, EN + DA.
5. **How it works** — Tier 0 / Tier 1 / Tier 2 (reserved) cards, with the honest numbers from the 36-case experiment.
6. **Self-test** — "Run 36-case self-test" button + confusion table (missed / false prompts / latency).
7. **History** — recent scans with verdict chips.
8. **Footer** — Atlas, Eigin spec link, repo link, "built with Kiro".

## Interaction rules

- Scan runs on button click and on Cmd/Ctrl+Enter; results appear with one orchestrated reveal, not scattered animations.
- Errors (empty input, fetch failure) explain what went wrong and how to fix it, in the interface's voice.
- Reduced motion: no reveal animation when `prefers-reduced-motion` is set.
