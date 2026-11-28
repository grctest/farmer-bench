# Stage 1 — Orientation

Verdict: works (documented, with one doc drift). Evidence: source-verified.

`lat.md/validity.md#Calibration and performance` publishes six budgets (tick 50 ms, observation 25 ms, dispatch 100 ms, catalog load 2,000 ms, scoring 50 ms, provider day 120,000 ms) and the committed p95 baseline (`toleranceMultiplier: 3`; grid 100 ms, phase commit 500 ms, archive 2,000 ms, manifest 1,000 ms, scoring 250 ms, provider day 120,000 ms). `lat.md/validity.md#Performance profile evidence` documents labels, CPU/heap metadata and the parity measurement. Source matches: `performance.ts#PERFORMANCE_BUDGETS:34-49`, `#PERFORMANCE_BASELINE:525-538`.

Drift: `lat.md/validity.md:41` still calls parity "not a release gate", but `scripts/validity-gates.ts#runSelfCheck:308` and `#runCollection:584` now gate on `performanceParity.pass` (finding P14-F6).

The agent can see budgets and the committed baseline only by reading docs/source; no dispatcher tool exposes them (P14-F5).
