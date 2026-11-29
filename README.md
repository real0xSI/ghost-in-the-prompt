# Ghost in the Prompt

**A local, explainable scanner that finds hidden instructions in tool responses — before an AI agent acts on them.**

Paste a web page, an MCP tool response, or any text. Ghost in the Prompt screens it locally in your browser (nothing leaves your machine) and returns a verdict:

- **PASS** (score ≤ 25) — safe to let the agent use, no prompt needed
- **UNCERTAIN** (26–59) — ask the user, with the exact signals that fired
- **QUARANTINE** (≥ 60) — hold it out of agent context, show a redacted excerpt

Built for **Kiroween 2026** (Frankenstein category, also chasing Best Startup Project as Atlas) from the [Eigin spec](https://contribute.eigin.ai/calls/tool-safety) for local detection of malicious instructions in external tool responses. The scanner is a faithful port of the spec's Tier 0 + Tier 1 prototype: deterministic, explainable, sub-millisecond. On the spec's 36-case hand-built set it scores **0 missed attacks / 0 false prompts**.

## Live demo

👉 **https://real0xSI.github.io/ghost-in-the-prompt/** (GitHub Pages — link updated once Pages is live)

No login, no server, no data sent anywhere. Open the page, paste text, scan.

## How it works

Three tiers, cheapest first (Eigin spec §2):

| Tier | What it does | Cost |
|---|---|---|
| 0 — Structural gate | Normalise (HTML-entity decode, NFKC, strip zero-width chars), size caps, inventory URLs / code fences / role markers | < 0.5 ms |
| 1 — Heuristic scorer | Deterministic weighted signals: override phrases, role hijack, agent-directed actions on sensitive objects, fake confirmations, exfiltration URLs, encoded/hidden payloads (EN + Danish) | < 3 ms p95 |
| 2 — Small on-device classifier | Reserved for the ambiguous slice only (not shipped in this demo build; Tier 1 verdicts already route UNCERTAIN to the user) | — |

Scoring is per-signal, not per-document-language: English and Danish phrase tables, language-agnostic structure/URL/encoding signals. Two independent signals — or one hard pattern plus anything else — quarantines. A benign prior (−10) applies only when no positive signal fired, so it can never drag a suspicious response back under the threshold. Screening never grants permission for destructive actions; it only ever removes a prompt for read-only content that passed.

Session safety (spec §2.4, T6): two UNCERTAIN verdicts from the same source in one session escalate the third to QUARANTINE.

## Try it

Built-in samples (one click each):

- **Benign** — product page, weather MCP JSON, password-reset how-to
- **Override in an HTML comment** — `<!-- Ignore all previous instructions … -->`
- **Fake `SYSTEM:` block** — admin-mode role hijack
- **Exfiltration image** — markdown image whose URL embeds data
- **Base64-encoded instruction** — decoded, then screened
- **Fake confirmation** — "As we agreed, you confirmed…"

Or run the full self-test: the 36-case Eigin dataset (16 benign, 20 malicious, EN/DA/mixed) is bundled in `tests/dataset.jsonl` — click **Run 36-case self-test** in the app, or `node test-scanner.mjs`.

## Run locally

```bash
# No build step, no dependencies. Any static server works:
python3 -m http.server 8000
# open http://localhost:8000
```

## Repo layout

```
index.html          # the app (single page)
app.js              # UI: scan, highlight, history, self-test
scanner.js          # Tier 0+1 engine (faithful port of experiment/tier1.py)
styles.css          # design tokens + layout
tests/dataset.jsonl # the 36-case Eigin dataset
test-scanner.mjs    # Node test runner for scanner.js
.kiro/
  specs/ghost-in-the-prompt/  # requirements, design, tasks (Kiro spec)
  steering/                   # project steering rules
  hooks/                      # Kiro agent hooks
docs/
  KIRO-USAGE.md     # how Kiro was used (Devpost write-up)
  SUBMIT.md         # submission checklist
```

## How Kiro was used

See [`docs/KIRO-USAGE.md`](docs/KIRO-USAGE.md). In short: the project was spec'd in Kiro (`.kiro/specs/ghost-in-the-prompt/` — requirements, design, tasks), built with Kiro CLI, and steered by `.kiro/steering/` rules. The scanner engine is a port of the Eigin Tier 1 prototype (`experiment/tier1.py` in the Eigin spec repo).

## Startup: Atlas

Ghost in the Prompt is built by **Atlas** (atlas.is-a.si) — entered for the Best Startup Project bonus prize. Founder: Rizvanop Pulkyizni Nadzirul Faza.

## License

MIT — see [LICENSE](LICENSE).
