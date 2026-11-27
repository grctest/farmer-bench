# Stage 3 — Burn

## Question

Does `machineFuelBurnL` drive a real per-operation tank draw, or is it a display number?

## Intended contract (docs)

`lat.md/machinery-labor.md#Fuel and logistics` (line 17) says `machineFuelBurnL` computes burn per operation; `lat.md/scheduler.md#Scheduling loop` (lines 31–35) says the scheduler posts fuel/wear costs and gates crop completion. `lat.md/engine-support.md#Engine support utilities#Effects and commands` (line 23) names `planOperation` as the physics helper that computes duration, fuel and coverage.

## What works

- **`machineFuelBurnL` has a live production caller.** `src/farmbench/engine/machinery.ts#machineFuelBurnL:621-639` is imported and called by `src/farmbench/engine/machinery-system.ts#createMachinerySystem:106-110` inside the machinery tick, with hours from `order.lastProgressHours`, the catalog rate from `fuelRateLPerHour` (machinery-system.ts:290-306) and a combined calibration/weight uplift from `regimeFuelUplift` (337-360).
- **The draw mutates the physical tank.** `src/farmbench/engine/machinery-system.ts:160-171` computes `tankBefore - burnL`, rounds to 0.01 L, and clamps to 0 when the tank cannot cover the burn. A breakdown branch also debits the tank at lines 143-157.
- **Observed on seed 1:** after `refuel → 70 L`, `start_work_order(till) → activate_work_order`, the first progressed tick reported `lastProgressHours: 5.520797…`, `tank: 0` (from 70 L) and `status: paused_operator`; `observedDeltaL: 70`. The draw is real state mutation, not a display value.
- **Uplifts are live inputs:** `machineWeightFuelUpliftPct` (`src/farmbench/engine/machinery.ts:533-550`) is consumed at machinery-system.ts:354; the probe's example returns the 0.15 cap, and `regimeFuelUplift` also reads calibration debits.

## What is broken or missing for an AI agent

- **The caller is gated on `machine.fuelTankL !== undefined` (machinery-system.ts:100), so the burn path is opt-in.** Every opening machine has `fuelTankL: null`; the unrefueled probe completed a till order (`active → complete`) with `tank: null` and zero physical draw. The helper is live, but only after the agent explicitly refuels.
- **Burn is sized from the catalog rate while the ledger is sized from a flat 12 L/h** (stage 6). For the observed 5.52 h, the 70 L tractor tank emptied completely, yet the posting was 6,625¢ = 66.25 L-equivalent at 100¢/L. The agent sees a tank drained faster than the litres it was charged for.
- **Engine hours are not fuel hours.** `lastProgressHours` comes from the work-order progression, and the machinery tick only considers an order when `lastProgressTick === clock.ticks` (machinery-system.ts:86-92). Any progress path that does not stamp that tick will post cost (scheduler) without a matching tank draw (machinery) — the operator sees the mismatch only in the ledger.
- **No forecast is exposed.** Nothing in `get_machinery_status`, `get_inventory` or `buildObservation` surfaces the catalog `fuel_l_per_hour` or expected litres for the queued operation (stage 1), so the burn cannot be planned from tools.

## Fix

1. Initialise `fuelTankL`/`fuelCapacityL` for all opening machines (stage 1 fix) so the live `machineFuelBurnL` path runs without an explicit refuel prerequisite.
2. Make the scheduler and machinery tick share one burn quantity: compute litres once from `machineFuelBurnL(hours, rate, uplift)` and pass that to both the tank draw and the ledger posting (see stage 6 / finding F2).
3. Add a per-machine `burnForecastLPerHour` and `estimatedRunwayL` to `get_machinery_status` and the observation fuel view.

## Evidence citations

`src/farmbench/engine/machinery.ts#machineFuelBurnL:621-639`, `#machineWeightFuelUpliftPct:533-550`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem:71-209`, `#fuelRateLPerHour:290-306`, `#fuelCapacityFor:312-325`, `#regimeFuelUplift:337-360`; `src/farmbench/engine/scheduler/work-orders.ts:819-827,907-908` (`lastProgressHours`); probes `fuel-probe.out2.json` fields `stage3.ticks`, `stage3.tankBefore`, `stage3.tankAfter`, `stage3.observedDeltaL`, `stage45.unrefueled.ticks`.
