# Stage 6: Observation and alerts

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Status tool | `get_field_status` is a read-only tool in the field/observe surface; it publishes soil nutrient, nitrate-leaching and P/K-runoff readouts ([[../../../src/farmbench/engine/observe-views.ts]]:2197, 2275). | source-verified |
| Inventory disclosure | Observation slices expose inventory lots and values; in-transit input exposure is reported by `inputMarketExtras` ([[../../../src/farmbench/tools/registry/market-input-read.ts]]:12-27). | source-verified |
| Rate/window guidance | Order-time results echo the effective rate, source, MRTN credited recommendation and split-N staging warnings ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1435-1498, 1743-1747). | source-verified |
| Rejection guidance | `TOP_DRESS_CUTOFF`, `RATE_ABOVE_MAX`, `EXPIRED_PRODUCT`, `INSUFFICIENT_INVENTORY` carry the offending values (registry-work-orders.ts:1311-1318, 1360-1367, 1390-1396, 1619-1628). | source-verified |
| Next enabling tool | Refusals from `createOperationWorkOrder`/activation carry `enablingTool` (see stage 7). | source-verified |

## Trace

- Build: `buildObservation` gathers alerts ([[../../../src/farmbench/engine/observe.ts]]); field decision projection uses the latest soil-test date ([[../../../src/farmbench/engine/observe-alerts.ts]]).
- Inventory, rate, window and next tool are disclosed at order time and in field status.

## Findings

- **N-7 (Low):** there is no standing field-status alert for N sufficiency below a threshold or for a pending N recommendation. The only underfeeding signal is the order-time `corn_underfed` warning string (registry-work-orders.ts:1494-1498), which an agent sees only after it has already booked an order.

## Stage verdict

**Partial.** State and rejection reasons are observable, but proactive N-advice is thin.
