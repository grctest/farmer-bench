# Stage 2 - One-shot credit

`settleSoilTestNitrateCredits` applies each test's credit once and stamps the
record - but the stamped credit is written back into the pool it was measured
from, and a new test can repeat it.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Night caller | `financeSystem.runNight` -> `settleStripTrialsNight` -> `settleSoilTestNitrateCredits` | source-verified `src/farmbench/engine/finance-system.ts:201`, `src/farmbench/engine/strip-trials.ts:332` |
| Engine | `settleSoilTestNitrateCredits` | source-verified `src/farmbench/engine/soil-test.ts:527-575` |
| Skip condition | record already has `nitrateCreditSettlement`, or result not available | source-verified `soil-test.ts:539-544` |
| Credit | `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)` | source-verified `soil-test.ts:545-549` |
| Gap cap | `nitrateGapKgHa = max(0, measuredKgHa - soil.nitrateNitrogenKgHa)` | source-verified `soil-test.ts:551-554` |
| Applied | `appliedKgHa = min(creditedKgHa, nitrateGapKgHa)` | source-verified `soil-test.ts:555` |
| Mutation | `applyNutrientFlux(soil, { applied: { nitrogenKgHa: appliedKgHa } })` | source-verified `soil-test.ts:556-562`, `src/farmbench/engine/soil.ts:747-788` |
| Stamp | `nitrateCreditSettlement: { creditedKgHa, settledAt }`, stamped even when applied is 0 | source-verified `soil-test.ts:563-570` |
| Persist | field soil and `soilTests` replaced immutably | source-verified `soil-test.ts:572-574` |
| Invariants | `assertSoilTestRecord` validates the settlement marker | source-verified `soil-test.ts:653-720`, `src/farmbench/engine/state/invariants.ts:606-624` |

## Trace

On every Night tick, each field with an available, unstamped test computes the
freshness-weighted credit, applies at most the amount needed to restore the
nitrate pool to its measured value, and stamps the test. A replay of the same
record is a no-op (`:539-544`). A *new* test is a new record with no marker, so
it computes a new credit from a new measurement - which includes any nitrate the
previous settlement restored.

## Gates

- Exposed: **pass** - runs from the Night system, not a public mutation.
- Reachable: **pass** - any filed, available test.
- Executed: **pass** - real soil mutation, marker makes each record one-shot.
- Effective: **partial** (F1) - the mutation tops the pool back up to the
  measured stock after uptake, while the recommendation (`nutrient-recommendations.ts:629-635`)
  also subtracts the same measured credit from the N rate. The same measured
  nitrate therefore both lowers the recommended fertilizer rate and re-enters
  the soil as available N. Successive tests repeat the top-up. The cap at
  `:551-555` bounds each top-up so the pool never exceeds the measurement, which
  is why this is not ranked High; but it does not remove the second use of the
  measurement, and a measurement that is high by sampling error injects that
  error as real N.
- Observable: **partial** - the settlement is persisted on the record but no
  tool reports `settledAt` or the applied amount distinctly from the credit.
- Durable: **pass** - marker and soil survive the tick; the marker is year-agnostic.
- Repeatable: **partial** - a second test does not re-credit the *same record*,
  but does re-credit the *same nitrate* after a top-up (F1).
