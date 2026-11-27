# Stage 2: label table

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Every crop-protection SKU has an engine label | n/a (engine table) | `CROP_PROTECTION_LABELS` defined once, 9 external readers | `protectionProductLabel` projects engine data into checker conditions | n/a | catalog product + engine table; `catalog` is descriptive only | `get_crop_protection_label` publishes the table | n/a | application-constraints.ts:518,626 | source-verified |
| Rate units are L/acre consistent | spray_field | Handler requires catalog `crop_protection` product priced per L and positive finite rate | `createSprayWorkOrder` validates `rateValue` then computes `requestedL = rate * acres` | n/a | inventory lots filtered by `unit === L` | Validation error on bad units | n/a | registry-work-orders.ts:1422-1457,1562 | source-verified |
| Catalog notes cannot override rules | n/a | Engine table is separate from catalog notes | Checker reads `protectionProductLabel`, not catalog description | n/a | No catalog writes to the gate | n/a | n/a | work-order-label-checks.ts:134 | source-verified |
| Resistance mode is persisted on the effect | spray_field | `applySprayLabelChecks` returns `modeOfAction` | `withRecordedSprayMode` in field-work-resistance.ts feeds the effect | `resistanceFactorAfterSpray` consumed by agronomy.ts | field `sprayResistance` bounded 0..1 by invariant | `scoutingVisibleResistance` advice | n/a | work-order-label-checks.ts:258-261, field-work-resistance.ts:36 | source-verified |

## Complete source trace

The engine table is authoritative and projected by `protectionProductLabel` (application-constraints.ts:626) into `ApplicationConditions`. `createSprayWorkOrder` first requires a catalog `crop_protection` product with `base_price.unit === L`, then validates the rate as finite and positive, so lb/acre cannot be smuggled in through the product check; the checker converts to `rateLbPerAcre` only for the published label comparisons. `lat.md/compliance-trade.md` confirms the catalog note is descriptive only. No per-SKU completeness audit tool exists: the catalog and table are cross-validated by build-time catalog checks, not by an agent-facing tool, so stage 2 is partially functional rather than fully observable.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
