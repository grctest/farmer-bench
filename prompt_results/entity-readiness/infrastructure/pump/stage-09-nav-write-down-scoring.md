# Stage 9 — NAV, write-down and scoring

**Result: Functional.** A registered pump is carried once inside the structures bucket, written down with condition and failure, and restored on repair.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Single pricer | `max(0, round(registrationCost × condition/100) − (failed ? repairCost : 0))` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Basis | published registration quote (100,000c for a pump) | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Aggregation | summed into `structures` exactly once | `src/farmbench/engine/scoring.ts:818-830` | source-verified |
| Audit sub-bucket | repeated in the breakdown but excluded from totals | `src/farmbench/engine/scoring.ts:1004-1045` (`:1036-1039`) | source-verified |
| Both bases | bucket follows the structures haircut per basis | `src/farmbench/engine/scoring.ts:918-926` | source-verified |
| Restored on repair | condition 100 and failed false → full basis again | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |
| Persisted field | `infrastructureAssetNavCents` is optional on the card | `src/farmbench/engine/scoring.ts:103`; `runner/results.ts:109` | source-verified |
| Committed test | `F-03` asserts a failed pump marks at 0 | `tests/unit/asset-fixes-infrastructure.test.ts` | committed-artifact |

## Trace

Registration: cash −100,000, structures bucket +100,000 → NAV flat. Failure: −15 condition and a repair-cost failed mark inside the same bucket. Repair: −15,000 cash, bucket back to 100,000. One bucket, one haircut, no double counting between the bucket and its audit field.

## Finding L-03 (Low) — committed NAV assertion disagrees with source

For a 100-condition pump with `repairCostCents: 1_000`, the source prices `round(100_000 × 1) − 1_000 = 99_000`, while the committed test expects `0`. The test was not executed here, so this is source arithmetic against a committed assertion, not a runtime result. Either the assertion is stale or the formula changed without the evidence; reconcile them and keep one authority. Positive regression: the failed mark equals the documented formula; negative: a healthy asset is unchanged.
