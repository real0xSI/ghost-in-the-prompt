# How Kiro was used — Ghost in the Prompt

## The project

Ghost in the Prompt is a local, explainable scanner that finds hidden instructions in tool responses before an AI agent acts on them. It is built from the Eigin spec for local detection of malicious instructions, for Kiroween 2026 (Frankenstein category).

## Kiro in the workflow

- **Specs first:** the project was specified in Kiro's spec workflow before any code was written — `.kiro/specs/ghost-in-the-prompt/requirements.md`, `design.md`, and `tasks.md` define what the scanner must do, how it must look, and the order of work.
- **Steering:** `.kiro/steering/security.md` encodes the non-negotiable rules (screening is advisory, never a guarantee; honest evidence; no tracking; thresholds come from the spec, not from tuning).
- **Hooks:** `.kiro/hooks/on-save.md` — every save of the scanner re-runs the 36-case self-test; the test must stay at 0 missed attacks / 0 false prompts.
- **Kiro CLI:** `kiro-cli` 3.7.1 installed in the build VM. Kiro logs in via AWS Builder ID (no API key), so the login step was done by the founder in the browser; the CLI session was then used for the build session (spec → implementation → verification loop).
- **What Kiro built:** the Tier 0+1 scanner engine (a faithful port of the Eigin Python prototype to dependency-free JavaScript), the single-page web app, the 36-case self-test runner, and the docs in this repo.

## Honest note

The scanner's headline numbers (0 missed attacks / 0 false prompts) are measured on the spec's 36-case hand-built dataset, not on real-world traffic. The app says so on the page. Tier 2 (a small on-device classifier for the ambiguous slice) is designed in the spec but not shipped in this build — UNCERTAIN verdicts already route to the user, which is the safe fallback.
