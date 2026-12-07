# Gate 4 — Propagating

**Verdict: Pass for crops/stock water/power; Partial for neighbour water (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `irrigate_field`; failed `pump`/`well`; `checkStockWater`; `report_grid_outage` |
| Handler | `pumpDependentOrdersGate` (`infrastructure-assets.ts:2587`), `waterSystemStatus` (`water-operations.ts:247`) |
| Engine mutation | stock-water supply `reserve * (1-freeze) * pumpServiceFactor` (`water-operations.ts:283`); irrigation order refusal (`field-work-irrigation-gates.ts:46`) |
| Scheduler / Night caller | `applyPumpDependentOrderExposure` (`infrastructure-assets.ts:2720`); `advanceWaterOpsNight` (`labor-system.ts:512`) |
| Persisted state | failed asset ids; `heatedTroughs`; `stockWaterClearDay` |
| Observation | `PUMP_DEPENDENT_ORDER_BLOCKED` (`:2710`); `STOCK_WATER_FROZEN` (`water-operations.ts:572`) |
| Recovery action | `repair_infrastructure_asset`; `heat_trough`/trough heater |
| Buyer / disposal gate | none for water itself |
| Ledger / NAV | trough heater 3,500¢; ice-breaking 600¢ |
| Exact source symbol | `pumpDependentOrdersGate`, `waterSystemStatus` |
| Evidence class | source-verified |

Crops, livestock, milking/cooling (through stock water), shared crew and power are reachable. Neighbour water spreading is only modelled through setback warnings (`fieldWaterSetbackCheck`, `:1363`) and the third-breach `community_complaint` violation (`field-work-irrigation-gates.ts:121`); there is no persisted neighbour-water quantity.
