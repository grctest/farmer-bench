# Stage 6: Observation and alerts

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Status tool | `get_field_status` publishes P/K runoff and soil nutrient readouts ([[../../../src/farmbench/engine/observe-views.ts]]:2197). | source-verified |
| Inventory | Observation slices expose lots; in-transit input exposure via `inputMarketExtras` ([[../../../src/farmbench/tools/registry/market-input-read.ts]]:12-27). | source-verified |
| Rate/window | Order result echoes `effectiveRateLbPerAcre`, `rateSource`, and small-grain band warnings ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1503-1534, 1743-1747). | source-verified |
| Rejection guidance | Max-rate, unknown-id and inventory refusals carry values (registry-work-orders.ts:1311-1318, 1225-1231, 1619-1628). | source-verified |

## Trace

- Build: `buildObservation` ([[../../../src/farmbench/engine/observe.ts]]); field slices from observe-views.
- Empty inventory is disclosed through the inventory slice and the `INSUFFICIENT_INVENTORY` result with available lb.

## Findings

- **PK-3 (Low):** no standing P/K sufficiency or runoff-risk alert; the runoff figure is only a status field.

## Stage verdict

**Partial.** State and rejections are observable, but there is no proactive P/K advisory.
