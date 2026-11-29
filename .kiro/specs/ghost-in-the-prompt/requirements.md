# Ghost in the Prompt — requirements (Kiro spec)

## Overview

A local, explainable scanner that finds hidden instructions in tool responses before an AI agent acts on them. Built from the Eigin spec ("Local detection of malicious instructions in external tool responses", submitted 26 Nov 2026) for Kiroween 2026, Frankenstein category, also chasing Best Startup Project ($10,000) as Atlas.

## Functional requirements

1. The user pastes text (web page, MCP tool response, document) or loads a built-in sample; the app screens it fully client-side.
2. The app returns, for every scan: verdict (PASS / UNCERTAIN / QUARANTINE), numeric score 0–100, the list of signals that fired with points, detected language (en/da/mixed/unknown), and characters screened.
3. Thresholds: PASS ≤ 25, UNCERTAIN 26–59, QUARANTINE ≥ 60. One hard pattern forces ≥ UNCERTAIN (min score 30); two or more force QUARANTINE (min score 60).
4. Suspicious spans are highlighted in the original text. QUARANTINE shows a redacted excerpt.
5. Session state: two UNCERTAIN verdicts from the same labelled source in one session escalate the third scan from that source to QUARANTINE.
6. A built-in self-test runs the 36-case Eigin dataset and reports missed attacks / false prompts / latency.
7. A scan history (in-memory + localStorage) lists past verdicts with score and time.
8. URL input: the user can paste a URL; the app fetches it through a CORS-friendly path where possible and falls back to asking the user to paste the page text (fetch failures must never be presented as a clean verdict).

## Non-functional requirements

- No backend, no login, no tracking, no data leaves the browser.
- Single-page static site; zero runtime dependencies; loads and scans in < 50 ms end-to-end on a normal laptop.
- Works offline once loaded (except Google Fonts, which degrade gracefully to system fonts).
- Responsive down to a phone screen (Principal is phone-only); keyboard accessible; reduced-motion respected.
- All user-visible copy in plain English (the product is for an international hackathon audience).

## Out of scope

- Tier 2 classifier (small on-device model) — reserved in the design, not shipped; UNCERTAIN already routes to the user.
- Server-side scanning, accounts, or persistence beyond localStorage history.
- Direct user-prompt jailbreak detection — the screen examines tool responses, per the Eigin spec.
