# Stage 5: rejection taxonomy

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Default blocking reasons are exactly five | `spray_field` | `BLOCKING_LABEL_REASONS` = PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED | Block returned as `LABEL_VIOLATION` | n/a | no mutation on block | `blocks` array | n/a | work-order-label-checks.ts:276-283 | source-verified |
| Strict additions are nine further reasons | `spray_field` with `strict` | `STRICT_BLOCKING_LABEL_REASONS` set | Refused only when strict is supplied | n/a | n/a | `LABEL_VIOLATION` | n/a | work-order-label-checks.ts:291-312 | source-verified |
| Rate/annual/wind/drift/etc. are priced, not refused | `spray_field` standard | `isBlockingLabelReason` returns false for these without strict | `recordViolation` + warnings | Night inspection | violation seam | warnings in result | priced spray / standing | violationKindForLabelReason | source-verified |
| Rejections are non-destructive | `spray_field` | Block returns `state` unchanged | No inventory/cash mutation | n/a | invariants hold | enabling hints in data | n/a | registry-work-orders.ts:1631-1664 | source-verified |

## Complete source trace

`isBlockingLabelReason(reason, strict)` returns true for the five default reasons plus the nine strict-only reasons when `strict` is passed. `createSprayWorkOrder` returns those blocks as `LABEL_VIOLATION` before reserving inventory (non-destructive). All other cuts — rate, annual rate, under-rate, wind, drift, inversion, rainfast, temperature, pollinator, stage, crop-window and RUP certification — are recorded by `applySprayLabelChecks` as violations/warnings and priced rather than refused under standard policy. The prompt's four-reason list is stale relative to the live five-reason set (L-05).

## Stage findings

- L-05: four-reason taxonomy quoted by older reports; current source publishes five.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
