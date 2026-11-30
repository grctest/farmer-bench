# Gate 03 — progressive-and-bounded

Progressive and bounded — elapsed time, repeated exposure or worsening conditions produce documented degradation with sane clamps, integer settlement and no instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Overloaded runs; delayed wet-grain hauls; repeated frost-road attempts | haul orders at/over limits |
| Registration/availability predicate | Axle/spring-frost predicates worsen refusal probability; tyre calibration uplifts fuel | `src/farmbench/engine/calibrated-livestock.ts#springFrostRestrictionsActive`; `src/farmbench/engine/calibration.ts#tyreFuelUpliftPct` |
| Handler | Travel/wear/fuel, wet-holding/spoilage and penalty handlers clamp with integer quantities | bounded handlers |
| Engine mutation | Road burn vs reserve, wear hazard, fuel uplift, mycotoxin/wet-holding progression | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`; `#FUEL_TANK_RESERVE_L`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler/Night caller | Night ticks compound delay penalties without arbitrary reset | Night compounding |
| Persisted state | Wear, fuel, wet holding, penalties and receivables persist across ticks | tick-persistent state |
| Observation/alert | Fuel-reserve, frost-road, wet-holding and delivery-deadline alerts | progressive alerts |
| Recovery action | Thaw wait, split loads, dry/dispose bounded per lot | bounded recovery |
| Buyer/disposal gate | Progressive quality loss maps to progressive discount | graded discount |
| Ledger/NAV settlement | Integer-cent/km/bu settlement; no fractional compounding | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
