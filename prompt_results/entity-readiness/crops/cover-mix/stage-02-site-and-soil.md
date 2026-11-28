# Stage 2 — Site and soil: best and worst ground

## Claim under audit

Verify soil factors, interval 0 and +2%/-0.05 effects are attributable to biomass.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `plant_intercrop` |
| Registration + availability predicate | field-work registry |
| Handler | soil-grading.ts; crop-quality.ts#rotationWeedPressure:1388 / #refinedRotationQualityFactor:582 |
| Engine mutation | Stand and successor quality mutate |
| Scheduler / Night caller | Interseed work order binds drill |
| Persisted state + invariants | ROTATION_INTERVAL_YEARS.cover_mix = 0 (:1331) |
| Observation / alert | get_field_status publishes soil factors |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | crop-quality.ts:606-611,615,1331,1395-1406; crop-operations.ts:1092-1135 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Rotation interval 0 | crop-quality.ts:1331 | source-verified | PASS |
| 2 | N credit scales with biomass fraction | crop-operations.ts:1094-1111 | source-verified | PASS |
| 3 | +2% quality and -0.05 weed pressure live | crop-quality.ts:606-611,1406 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 2 verdict: soil and successor effects are live and biomass-attributed.
