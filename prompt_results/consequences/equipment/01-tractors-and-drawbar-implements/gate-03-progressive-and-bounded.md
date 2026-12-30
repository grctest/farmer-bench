# Gate 3 — Progressive and bounded

**Verdict: Fully functional.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | Work-order advancement (`advance_work_order`), `configure_machine` physics stamps, `refuel`, Night machinery system. |
| Registration / availability predicate | `machineWorkRateFactor` and `breakdownHazard` read condition each tick; no caller can supply condition. |
| Handler | `createMachinerySystem` per operating hour: fuel draw → wear → breakdown roll → structural/till roll. Weights are explicit clamps. |
| Engine mutation | `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineColdExposureLossPct`, `machineWeightFuelUpliftPct`, `fuelBurnAgainstReserve`. |
| Scheduler / Night caller | Night tick and `advanceWorkOrder` progress loop. |
| Persisted state | `condition` (0..100), `fuelTankL` (≥5 L floor), `coldExposureNights` (≤6/yr), `odometerKm`, service clocks. |
| Observation / alert | Numeric status fields plus `FUEL_RESERVE_LOW`, `SERVICE_DUE`, `MACHINE_GROUNDED`. |
| Recovery action | Each bound is reachable from the field: service resets clocks, calibration re-stamps ordinals, repair restores condition. |
| Buyer / disposal gate | `realisticResaleValueCents` is condition/hours-derived, so the bound flows into the sale quote. |
| Ledger / NAV settlement | Bounded cost each tick; no unbounded integer path (`Math.min`/`Math.max` guards). |
| Exact symbols | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineWorkRateFactor`, `#machineColdExposureLossPct`, `#MACHINE_FUEL_BURN`, `#machineWeightFuelUpliftPct`. |
| Evidence class | source-verified. |

## Explicit bounds (source-derived)

| Lever | Formula and clamp |
|---|---|
| Wear per tick | `hours * wearFactor * 0.1`, clamped to ≤ 5 points/tick; `wearFactor = (freezing ? 4 : 0.5) * (1 + fuelQuality) * (1 + foulingWearUplift)`; weather multiplier `mud 2.5 / frozen 1.6 / cold 4`. |
| Breakdown probability | `breakdownHazard = min(0.25, 0.01 + 0.15 * condition * min(1, hours/10))`; overall probability capped at 0.6 after PPE/neglect/cold uplifts. |
| Work-rate factor | `0` below condition 40 (grounded), `0.8–0.9` for 40–69, `1.0` at ≥70 (`machineWorkRateFactor`). |
| Fuel burn | `machineFuelBurnL(hours, rateLPerHour, calibrationUplift, terrainUplift, qualityUplift)`; total uplift bounded so stacked neglect cannot more than double consumption (`calibrationFuelUpliftPct` clamps at 1.0). |
| Weight uplift | `machineWeightFuelUpliftPct` = `min(0.15, (implementKg + ballastKg) / 200_000)`. |
| Cold exposure | `machineColdExposureLossPct` up to 8 points/night; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; decay `1 / (1 + count * 0.25)`. |
| Service | `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineServiceOverdue` reads persisted clocks only. |
| Compaction | `compactionUplift` clamped to [0, 0.25]; `compactionYieldFactor` clamped to min 0.75; `deepCompaction` carries 0.9/yr under absolute ordinals. |
| Spill | `MACHINE_SPILL_MAX_L = 50`; spread share 1 / 0.25 / 0; cleanup `3600 + 15 * L`. |
| Fire | Night annual probability 0.02; damage 15 / 25 / 35 points; downtime 5 days. |
