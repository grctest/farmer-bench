# Stage 7 — Failure modes and recovery

Enumerate insufficient inventory or cash, an out-of-window application, a wrong crop or unit, a caller-forged rate and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

## Rejection matrix

| Case | Code | Source | State after | Specific / recoverable |
|---|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` (`requestedQuantityLb`, `reservedQuantityLb`, `availableQuantityLb`) | `registry-work-orders.ts:1831` | original state | yes — buy via `order_input`, then rebook |
| Insufficient cash (purchase) | `INSUFFICIENT_FUNDS` (`requiredCents`, `availableCents`) | `input-market.ts:844` | original state (nothing posted) | yes — sell/borrow then retry |
| Out-of-window top-dress | `TOP_DRESS_CUTOFF` (`cropId`, `stage`, `reason`, per-zone list) | `registry-work-orders.ts:1577`, `:1800` | original state | yes — change stage/omit growth stage |
| Out-of-window fall anhydrous | `FALL_N_GATED` (`allowed`, `warnings`, `form`) | `work-order-planning.ts:436` | original state | yes — wait for day ≥ 274 / soil < 10 °C or use urea |
| Wrong crop / product | `VALIDATION_ERROR` (`productId`, reason) when category ≠ fertilizer, unit ≠ lb, or id not in the closed set | `registry-work-orders.ts:1453` | original state | yes — use a `fertilizer-*` catalog product |
| Unknown product | `UNKNOWN_ID` (`catalogAvailable`) | `registry-work-orders.ts:1445` | original state | yes |
| Rate above ceiling | `RATE_ABOVE_MAX` (`requestedRateLbPerAcre`, `maximumRateLbPerAcre`) | `registry-work-orders.ts:1528` | original state | yes — lower the rate |
| Non-positive / invalid rate | `VALIDATION_ERROR` (`field: rate_lb_ac`) | `registry-work-orders.ts:1480` | original state | yes |
| Expired stock | `EXPIRED_PRODUCT` | `registry-work-orders.ts:1608` | original state | **partly** — trigger is caller-controlled (F-N4) |
| Caller-forged retention | `springPrecipMm` and `inhibitorUsed` are accepted as booking hints and persisted into `nitrogenRetentionFactor` | `work-order-planning.ts:398–438`, `registry-work-orders.ts:1845–1883` | retention altered, no cost | **no** — F-N5 |
| Caller-forged price | price keys are read-only ignored (`READ_ONLY_IGNORED_ARG_KEYS`) and echoed in `ignoredArgs` | `registry-work-orders.ts:1411–1431`, `input-schema-fallbacks.ts:953` | unchanged | yes |
| Duplicate application | no booking-level duplicate guard; repeating `fertilise_field` with a new `callId` (or new round, no `callId`) creates a second work order | `registry-work-orders.ts:1407`, `dispatcher.ts:939` | second order (over-application risk; burn accrues) | **expected behaviour, not an error**; a repeated call with the same `callId` replays the response instead |
| No capable machine | `NO_CAPABLE_EQUIPMENT`; proposed work order remains in `state.workOrders` and reserves inventory | `registry-work-order-zones.ts:499` | proposed order left behind | **partial** — F-N8 |
| Missing machine/operator pair | `VALIDATION_ERROR`; in `requireRunnable` flow the proposal is dropped only for capability/crop-scope codes | `registry-work-orders.ts:2893–2905`, `:2934–2960` | — | yes |
| Constructed by an unknown zone | `UNKNOWN_ZONE` | `registry-work-order-zones.ts:96` | original state | yes |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| Inventory shortage is refused with quantities | `createFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:1819–1837` | source-verified | PASS |
| Cash shortage posts nothing | `placeInputOrder` | `src/farmbench/engine/input-market.ts:844` | source-verified | PASS |
| Top-dress cutoff is refused both whole-field and per-zone | `isTopDressPastCutoff` | `src/farmbench/tools/registry-work-orders.ts:1577`, `:1800` | source-verified | PASS |
| Fall anhydrous is gated | `fallNitrogenOrderCheck` | `src/farmbench/tools/work-order-planning.ts:398` | source-verified | PASS |
| Wrong unit/category is refused | `createFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:1453` | source-verified | PASS |
| Rate ceiling is enforced | `fertilizerMaxRateLbPerAcre` | `src/farmbench/tools/registry-work-orders.ts:1523–1536` | source-verified | PASS |
| Rejections return the pre-call state | all early returns | `dispatcher.ts:1648` (state committed only from result) | source-verified | PASS |
| Caller `expiredStock: true` still blocks | `expiredFromLotMarker` | `src/farmbench/tools/registry-work-orders.ts:1592` | source-verified | **FAIL (F-N4)** |
| Caller `springPrecipMm`/`inhibitorUsed` influence settled N | `fallNitrogenOrderCheck` | `src/farmbench/tools/work-order-planning.ts:410`, `:431` | source-verified | **FAIL (F-N5)** |
| `NO_CAPABLE_EQUIPMENT` fully rolls back the proposal | `bindRunnableCropWorkOrder` | `src/farmbench/tools/registry-work-order-zones.ts:497–507` | source-verified | **FAIL (F-N8)** |

## Gate verdict

**Partially functional.** Most failure paths are specific and non-destructive. Caller-forged retention and the caller-controlled expiry branch remain, and `NO_CAPABLE_EQUIPMENT` leaves a proposed order behind.
