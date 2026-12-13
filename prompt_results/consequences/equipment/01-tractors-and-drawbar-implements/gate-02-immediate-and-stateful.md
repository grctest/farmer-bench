# Gate 2 — Immediate and stateful

The first material effect must change persisted machine condition/fuel/
out-of-service state, work-order status, soil/crop state, safety, inventory or
liability.

**Gate verdict: PASS for wear/fuel/breakdown/till/repair/fire; FAIL for
cleaning, machine spill and fuel contamination (no state can be produced).**

## Trace tuple (shared)

| Element | Evidence |
|---|---|
| Public tool / action | `start_work_order` + `activate_work_order` (till), `configure_machine`, `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `refuel`, `lay_up_machine`, `manage_shop`, `sell_machine`, `list_machine_auction` |
| Registration / availability | Assembled in [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]]; work-order tools in [[src/farmbench/tools/registry-work-orders.ts]] |
| Handler | [[src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry]], [[src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry]], [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]], [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Engine mutation | [[src/farmbench/engine/machinery.ts#applyMachineWear]], [[src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve]], [[src/farmbench/engine/machinery.ts#repairMachine]], [[src/farmbench/engine/machinery.ts#applyMachineFireDamage]] |
| Scheduler/Night caller | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] (advance + `postWorkOrderCosts`), [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Persisted state | `MachineState.condition`, `engineHours`, `fuelTankL`, `odometerKm`, `outOfService`, `readyTick`, `calibrationDays`, `layUp*`, `lastFireEventId`; `FieldState.compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `seedbedQuality`, `lastTillageYearIndex/Day`; `WorkOrderState.status` |
| Observation / alert | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] `get_machinery_status`; notices `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `MACHINE_FIRE`, `FUEL_RESERVE_LOW`, `SERVICE_DUE`, `MAINTENANCE_COMPLETED`, `MACHINE_COLD_EXPOSURE` |
| Recovery action | `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `refuel`, `manage_shop`, `hire_contractor`, `buy_machine` |
| Buyer / disposal gate | [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]] → `sell_machine`; [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] → `settle_machine_auction` |
| Ledger / NAV | `postWorkOrderCosts` posts `fuel`/`inventory` or cash plus `repairs`/cash; repair posts `repairs`/cash; NAV reads `resaleValueCents` in [[src/farmbench/engine/scoring.ts#computeNav]] |
| Evidence class | source-verified; catalog rows committed-artifact |

## First persisted mutations by trigger

| Trigger | First persisted effect | Source |
|---|---|---|
| Till pass in normal weather | tractor and implement condition drop (`hours × 0.5 × 0.1`), engine hours rise, odometer +10 km/h; field compaction/seedbed/residue/deep-compaction/rooting-depth rewritten at completion | [[src/farmbench/engine/machinery.ts#applyMachineWear]], [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]] |
| Muddy (WFPS ≥ 0.85) / frozen work | wear ×2.5 / ×1.6 (and ×4 cold-season multiplier), fuel +15% / +5% | `weatherWearMultiplier`, `terrainFuelUplift` |
| Dry tank | order paused `machine refuel — tank dry`; no wear that tick | `fuelBurnAgainstReserve`, `createMachinerySystem` |
| Breakdown / structural break | `outOfService: true`, `readyTick`, `workshopJobId`; order `paused_operator`; notice | `rollBreakdown`, `tillageImplementBreakageHazard` |
| Repair | condition healed immediately, machine `outOfService` until `readyTick`; ledger posted once | [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]] |
| Fire | condition −25 (medium), `outOfService`, 5-day ready tick, once-keyed cash loss | `applyMachineFireDamage`, `settleMachineFireLoss` |
| Scheduled maintenance | condition → **100**, `outOfService: false`, clocks reset, flat fee | `runScheduledMaintenance` |

## Failures

- `clean_implement` cannot be invoked: no registry entry. No `lastCleanoutDay`
  or `foulingPct` mutation is reachable from a public action.
- No public action writes `MachineState.spill`; `MachineSpillState` is never
  created.
- No public action writes `MachineState.fuelContaminationPct`.
