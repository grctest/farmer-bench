# Stage 1 — Orientation

Verdict: works. Evidence: source-verified.

`lat.md/validity-evidence.md#Automated evidence assembly` says `buildValidityEvidence` maps only supplied inputs to v1–v10 and omits absent sections; `validityEvidenceComplete` requires a publishable report with at least nine gate results; V1–V5 and V8 remain opt-in. `lat.md/validity.md#Publication gates` defines V1–V9 plus conditional V10, with every missing section rendered as a failing gate.

Source matches: `evidence.ts#buildValidityEvidence:52-87`, `#validityEvidenceComplete:90-96`, `gates.ts#evaluateValidityGates:190-246` and `#missing:533-535`. The nine mandatory sections are V1–V5, V6, V7, V8, V9 (V10 conditional). An agent sees all of this in docs; no tool exposes it in-game (E15-F5).
