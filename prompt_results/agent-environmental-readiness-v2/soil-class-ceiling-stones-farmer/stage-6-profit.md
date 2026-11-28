# Stage 6 — Profit

A fixed-seed 365-day year must make inherent soil grading consequential regardless of management.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` requires paired evidence; `lat.md/enterprise-economics.md` covers returns.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `soil-class-ceiling-stones-farmer` (seed 3, metric nav, `deltaCents` 50413, `pass: true`) with distinct hashes, from a `fieldLens` that varies `stoneLoad` (`lifecycle-drivers-environmental.ts:730-736`) — this one is grading-specific, unlike the generic lenses.

**What is broken (source-verified + committed-artifact, Medium):** the proof covers stone load only, not class ceiling, wet compaction or stale lime; all reference seeds are unprofitable (F-4). **Fix:** extend the counterfactual to class ceiling and stale-lime variants and publish a profitable seed.

**Verdict:** stone-specific proof exists; full grading consequence and profitability unproven.
