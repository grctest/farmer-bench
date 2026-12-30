# Gate 2 — Immediate and stateful

**Verdict: Fully functional.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `start_work_order` / `configure_machine` / `refuel` / `calibrate_equipment` / `schedule_maintenance` / `repair_machine` / `clean_implement` / `lay_up_machine`; Night handlers (`createMachinerySystem`, `createSchedulerSystem`, `advanceIncidentsNight`). |
| Registration / availability predicate | Each tool is a registered entry with an input schema; binding runs `machineCapabilityVerdict` before an order activates (`DUE_SERVICE`, `FUEL_EMPTY`, `MACHINE_GROUNDED`, `IMPLEMENT_INCOMPATIBLE`, `COLD_START_REFUSED`, …). |
| Handler | Tool entry invokes a `FarmState` reducer which returns the new state and a code; `refuel` writes `fuelTankL`/`winterDiesel`; `configure_machine` writes `configure` (attachment, ballast, tyre, implement weight); Night writes wear, fuel, condition, `outOfService`, `readyTick`. |
| Engine mutation | `applyMachineWear` (+`condition`), `fuelBurnAgainstReserve` (`fuelTankL`), `applyFieldOperationCompletion` (`compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `weedSeedbank`, `seedbedQuality`, `lastTillage*`), `recordMachineSpill`, `applyMachineFireDamage`, `repairMachine`, `stampMachineFuelQuality` (unreachable). |
| Scheduler / Night caller | `advanceWorkOrder` sets `lastProgressTick/Hours`; `completeWorkOrder` calls `applyFieldOperationCompletion`; Night pumps the machinery system and incident system. |
| Persisted state | `MachineState` (`condition`, `engineHours`, `odometerKm`, `fuelTankL`, `outOfService`, `readyTick`, `attachmentId`, `calibrationDays`, `lastService*`), `WorkOrderState` (`status`, `pausedReason`, `lastProgressTick`), `FieldState` (`compaction`, `seedbedQuality`, `...`), `ledger`. |
| Observation / alert | Every mutation returns a `code`; `get_machinery_status` and `get_notices` read the persisted records. |
| Recovery action | `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `clean_implement`, `refuel`, `lay_up_machine`. |
| Buyer / disposal gate | `sell_machine` reads `condition`, `leased`, liens and in-use state — all persisted. |
| Ledger / NAV settlement | `postLedgerEntry` on the same reducer tick; NAV re-derives from `resaleValueCents` on the next `computeNav`. |
| Exact symbols | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#fuelBurnAgainstReserve`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`. |
| Evidence class | source-verified. |

## First material mutation per asset

- **Tractors**: first wear tick lowers `condition` (bounded, integer 0..100);
  dry tank clamps at the 5 L floor and pauses the order (`dry: true`); service
  due flags `DUE_SERVICE` and blocks rebinding; breakdown writes `outOfService`
  and `readyTick`.
- **Tillers**: till completion writes `seedbedQuality`, `compaction`,
  `deepCompaction`, `rootingDepthCm`, `residueKgHa` and the `lastTillage*`
  stamps; a missing `cultivator_depth` calibration multiplies seedbed quality
  by 0.8 and adds 0.03 draft.
- **A miss** (any asset) always leaves a persisted change: there is no
  "advisory only" mutation in these chains.
