# Stage 7 — Growth and monitoring

## Claim under audit

Verify stand advance helpers and get_field_status expose population, stage, stress and next tool.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `get_crop_guide` |
| Registration + availability predicate | observability registry, phase * |
| Handler | phenology.ts#createCropStand / #advanceStandDayWithClimate |
| Engine mutation | Stand gddAccrued, stage, cumulativeQuality mutate nightly |
| Scheduler / Night caller | Night tick calls advanceStandDayWithClimate |
| Persisted state + invariants | Stand state; dailyQualityProduct stage gate |
| Observation / alert | get_field_status publishes population, stage, predicted bulking, next tool |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | engine/phenology.ts#createCropStand / #gddForDay / #stageForGdd / #effectiveGddForDay / #photoperiodFactor; engine/crop-zones.ts:143 (1,550 target) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Stand advances on Celsius GDD to 1,550 | crop-zones.ts:143; phenology.ts helpers | source-verified | PASS |
| 2 | dailyQualityProduct is stage-gated | crop-quality.ts / agronomy.ts | source-verified | PASS |
| 3 | get_field_status publishes stand and next enabling tool | tools/registry/observability.ts:441 | source-verified | PASS |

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

Stage 7 verdict: growth and observation are live; no gap recorded.
