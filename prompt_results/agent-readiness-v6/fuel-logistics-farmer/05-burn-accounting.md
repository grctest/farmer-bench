# Stage 5 — Burn accounting

Trace work-order hours through machine fuel burn, uplift, reserve draw, dry
pause, and ledger cost.

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_machinery_status` publishes per-machine `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `pumpRateLPerHour` (`catalog fuel_l_per_hour`), `coldStartRiskPct`; `observation.fuel` repeats machine reserve rows. | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Reachable | Burn requires an active order with `lastProgressTick === clock.ticks` and `lastProgressHours > 0` bound to the machine (`isPowerUnit`). Tankless mounted implements cannot self-power (machine-capability `IMPLEMENT_INCOMPATIBLE`); `mulch`/`terminate_cover` require a fuel tank (`FUEL_REQUIRED`). | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Executed | `burnL = machineFuelBurnL(hours, fuelRateLPerHour, regimeFuelUplift + terrainUplift)` (or `roadHaulBurnL`). `regimeFuelUplift` folds calibration + `machineWeightFuelUpliftPct({implementWeightKg, ballastKg})` + `fuelQualityUpliftPct` + deep-till uplift. `fuelBurnAgainstReserve` clamps to above-5L usable and sets `dry`. | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#machineWeightFuelUpliftPct`, `#fuelBurnAgainstReserve`; `#regimeFuelUplift` in `machinery-system.ts`; `src/farmbench/engine/machinery.ts#fuelQualityUpliftPct` | source-verified |
| Effective | Tank draw writes `machine.fuelTankL = fuelDraw.tankAfterL`. Dry draw skips wear and pauses the order with `pausedReason` starting `'machine refuel'`; low reserve posts `FUEL_RESERVE_LOW`. | `createMachinerySystem`; `applyFuelReserveNotices` | source-verified |
| Observable | `observation.alerts` names `refuel` → `activate_work_order` for a dry-tank pause; `observation.fuel.machines` shows `usableFuelL`/`lowReserve`; `FUEL_RESERVE_LOW` and `FUEL_GELLING_RISK` notices. | `src/farmbench/engine/observe-views.ts` (~7488 paused-order alert); `observe-alerts.ts`; `machinery-system.ts` | source-verified |
| Settled / durable | On-board tank machines: refuel already expensed the fuel (`fuel_expense`/`inventory` or `fuel_expense`/`cash`); `postWorkOrderCosts` recognises that and posts **only wear** for them (`onBoardTank`). Tankless machines post `burnL * deliveredFuelPriceCentsPerL(dieselQuote)` to `fuel` and credit `cash`. | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | source-verified |
| Repeatable | Fuel is drawn after refuel; a paused order can be resumed with `activate_work_order` + `refuel` (the alert names both). | `observe-views.ts`; `machinery-system.ts` | source-verified |

## Resolved item (do not re-report)

- **F1 (High, resolved):** `postWorkOrderCosts` now derives
  `dieselCentsPerL = dieselQuoteCentsPerL({catalogProduct, supplyShocks, market})`
  and prices the burn with `deliveredFuelPriceCentsPerL(burnLitres,
  dieselCentsPerL)`, so burn and purchase use one delivered-price authority
  (`source-verified`, `src/farmbench/engine/scheduler/index.ts:2152`).

## Source-verified gaps

1. **Implement calibration is dropped from the machinery Night draw.**
   `createMachinerySystem` calls `regimeFuelUplift(machine, operation, clock,
   effectData)` (4 args, no implement), while the shared
   `workOrderFuelBurnL` (used by the scheduler cost path) passes
   `implementMachine`. If a planter/sprayer/combine carries its own calibration
   stamp, the tank draw and the computed ledger burn can disagree.
2. **`fuelQualityUpliftPct` / `stampMachineFuelQuality` have no live writer.**
   `refuel` never calls `stampMachineFuelQuality`, so
   `machine.fuelContaminationPct` stays undefined and quality-weighted burn is
   never exercised; contaminated lots are instead refused outright at the exit
   gate (`fuelLotExitGate`).
3. **Mounted implement burn is based on the caller-bound `machineId`.**
   `isPowerUnit` uses `boundId === machine.machineId`; if a work order is bound
   to a tankless machine that is nonetheless capability-valid (e.g. a
   tractor-mounted implement that slipped through without `required_power_hp`
   in the catalog), no fuel is drawn. The current mounted-implement refusal
   blocks the common case, so this is a guardrail to confirm rather than a
   demonstrated path.

## Verdict for this stage

**Partially functional** (source-verified). The tank draw, reserve clamp, dry
pause, weight uplift, and single delivered-price authority are wired. The
implement-calibration and contamination-uplift helpers are inert in the live
path, and draw/cost uplift can diverge.

### Post-remediation status (2026-12-31)

**Fully functional.** `createMachinerySystem` now resolves the working
implement and passes it to `regimeFuelUplift`, so the Night draw matches
`workOrderFuelBurnL` (F-05); `refuel` calls `stampMachineFuelQuality` with the
drawn lots' contamination share (F-06).
