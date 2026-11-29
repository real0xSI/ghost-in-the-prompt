# Steering — Ghost in the Prompt

- This is a security tool. Never present a screening verdict as a guarantee: screening is advisory and friction-reducing only; it never authorises an action. Say so in the UI copy.
- Be honest about evidence: the 36-case set is hand-built and small. The self-test reports exactly what it measured; never claim real-world rates.
- No network calls from the app except fetching a user-pasted URL on explicit request. No tracking, no analytics.
- All scores, thresholds, and weights come from the Eigin spec (`EIGIN-SPEC.md` §2.3). Do not invent or tune them without a test that proves the change.
- Every signal pattern must have a positive example and a benign counter-example in the dataset before it ships.
- Keep the app dependency-free and static. No build step.
