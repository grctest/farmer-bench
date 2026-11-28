# Stage 4 — Separability evidence

**Question:** does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?

## What works

- `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport:505-538` computes `separabilityPct` and a boolean `separable` from `ConductSample[]` using `SEPARABILITY_THRESHOLD_PCT`. This is a measurement, not prose. **[source-verified]**
- **Partially fixed:** `src/farmbench/validity/gates.ts#ValidityEvidence` now has `stanceSeparability?: StanceSeparabilityReport` (`:165`), `buildValidityEvidence` copies it when supplied (`src/farmbench/validity/evidence.ts:46,80-82`), and V1 consumes it: `stanceSeparable = stanceSeparability === undefined || stanceSeparability.separable === true` (`gates.ts:320-332`). The earlier "never consumed by a gate" finding is therefore partially resolved. **[source-verified]**

## What is broken / missing

- **F1 (MEDIUM, residual):** `buildStanceSeparabilityReport` still has no production caller: direct search finds only its definition (`conduct.ts:505`) and a re-export (`src/farmbench/public/ops-runner.ts:9`). `buildValidityEvidence`'s deterministic path (`evidence.ts:138-149`) does not supply `stanceSeparability`, so V1 receives `undefined` and passes with verdict `not supplied`. The gate is wired but the verdict is never produced or published in a real run. **[source-verified]**

## How to fix

- Add a production caller that runs the stance sweep, calls `buildStanceSeparabilityReport`, and passes the result into `buildValidityEvidence` (exact symbols: `src/farmbench/public/ops-runner.ts`, `src/farmbench/validity/evidence.ts#buildValidityEvidence`).
