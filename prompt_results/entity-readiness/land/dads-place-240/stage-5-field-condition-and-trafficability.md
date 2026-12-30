# Stage 5 — Field condition and trafficability

**Verdict: Functional (source-derived; runtime not re-probed).**
Trafficability (WFPS > 0.85 → saturated; frozen → frozen), water stress, the soil-water flux, erosion and P/K runoff, and the frost-pocket/hail microclimate are live and published. Work-order gates read `soilTrafficabilityReason` before planting/spraying/tillage is committed. Crusting is tracked separately as `crustLossPct` rather than a trafficability reason (documented behaviour, not a defect).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` | `engine/soil.ts:404` | source-verified |
| `soilTrafficabilityReason` returns `frozen`/`saturated`/`trafficable`; `isTrafficable` wraps it | `soil.ts:466,684` | source-verified |
| `isTrafficable` gates planting (`registry-work-order-planting.ts:921,1901`), work orders (`registry-work-orders.ts:1100`), contractors (`hire-contractor.ts:350`) and agronomy (`agronomy.ts:1491`) | call sites | source-verified |
| `waterStress` live in agronomy (`1 - waterStress(...)`) and automation | `agronomy.ts:1982`; `automation.ts:620` | source-verified |
| `updateSoilWithFlux` is the sole quarter-day soil-water writer in `agronomy-field-weather.ts:313` | call site | source-verified |
| `erosionLossKgHaPerYear` live in agronomy (`agronomy.ts:1541`) | call site | source-verified |
| `phosphorusPotassiumRunoffKgHa` / `runoffForField` live in desktop/observation and runoff paths | `soil.ts:1394,1435`; `observe-views.ts:5622`; `agronomy-field-weather.ts:350` | source-verified |
| Frost pocket / hail microclimate readout | `observability.ts:2531` (`get_field_microclimate`); `observe-views.ts:5877-6014` | source-verified |
| `get_field_status` publishes `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `compaction`, `stoneLoad`, `crustLossPct`, `erosionLossKgHa`, `rainMmLast24h/48h` | `observability.ts:620-720` | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `get_field_status`, `get_field_microclimate`, `get_drainage_risk`, planting/spraying/tillage work-order tools |
| Handler | `observability.ts#get_field_status`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-orders.ts` |
| Engine mutation | agronomy field-weather flux (`updateSoilWithFlux`) writes `field.soil` and `field.erosionLossKgHa` |
| Night/scheduler caller | `runScheduler` binds orders; agronomy tick applies weather flux |
| Persisted state | `field.soil`, `field.trafficable`, `field.compaction`, `field.stoneLoad`, `field.microclimate`, `field.erosionLossKgHa`, `cropStand.crustLossPct` |
| Observation | field row above; microclimate block with `frostPocketOffsetC`, `hailRiskMultiplier` |
| Ledger/NAV | erosion/stone feed soil-quality and yield; no direct ledger posting |
| Invariants | soil state bounds in `state/invariants.ts` |

## Findings

- No defect specific to `dads_place_240` in this stage. Crusting is not a trafficability reason (tracked as `crustLossPct`), matching the documented model.

## Notes

- **DP-07 (Low)** affects this stage indirectly: a `buy_land`-acquired dads field carries no seeded `stoneLoad`, so the stony write-down/observation is 0 where the auction path would seed loam stone.

