# Stage 2 — Best and worst working conditions and assignment

**Question:** Are good conditions (serviceable machine, matched header, fuel above 5 L, trafficable field, qualified rested operator on duty) and worst conditions (grounded <40, cold start/lay-up, mud, mismatched header, low fuel, low skill, at capacity) actually read before binding, with bad conditions rejected or penalised rather than silently accepted?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Machine condition before binding | `scheduler/machine-capability.ts#machineCapabilityVerdict` (185): `machineGrounded` → `MACHINE_OUT_OF_SERVICE`; `machinery.ts#machineGrounded` (723) uses `condition < GROUNDED_CONDITION` (=40, line 651) | source-verified |
| Fuel reserve before binding | `machine-capability.ts:290–304`: `FUEL_EMPTY` when `fuelTankL <= FUEL_TANK_RESERVE_L` (=5 L, `machinery.ts:1400`); activation pre-flight at `registry-work-order-activation.ts:961+` | source-verified |
| Lay-up / cold start before binding | `machine-capability.ts:173–184` `MACHINE_LAID_UP`; `:266–289` `COLD_START_REFUSED` from `coldStartFailureRisk` (`machinery.ts#COLD_START_UPSET_PCT` 0.25) | source-verified |
| Overdue service before binding | `machine-capability.ts:246–256` `DUE_SERVICE` with `schedule_maintenance` | source-verified |
| Header crop scope | `machinery.ts#headerCoversCrop` (984), consumed in `machine-capability.ts:95/545/946`, `registry/machinery-configure.ts:330`, `hire-contractor.ts:894/909` | source-verified |
| Trafficability | `scheduler/index.ts:1247` checks `field.trafficable` with `trafficOverrideFor`; `soil.ts#isTrafficable` (freeze <2 °C and ~95% field capacity) | source-verified |
| Smoke/lightning work window | `work-windows.ts#workWindowGateForOrder` (340) called by activation tool and resume paths, **not** by fresh queued→active dispatch | source-verified (MO-07) |
| Worker state before binding | `operatorQualifiedForOperation` (`scheduler/index.ts:275`) — employed, `workerAvailable`, daily shift cap, skill floor, specialty, spend authority | source-verified |
| Capacity / one machine at a time | `runScheduler` `usedMachineIds`/`usedOperatorIds` sets; `machineWorkRateFactor` returns 0 below condition 40 (`machinery.ts:379`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `create_*_work_order`, `activate_work_order`, `manage_workforce`, `configure_machine`, `refuel`, `repair_machine`, `lay_up_machine`, `manage_work_windows`.
- **Registration / availability:** work-order verbs in `registry/scheduler.ts`; machinery config/logistics in separate registries; `hire_contractor` policy-gated.
- **Handler:** `registry-work-orders.ts#createOperationWorkOrder`, `registry-work-order-activation.ts#activateOperationWorkOrder`, `engine/scheduler/index.ts#runScheduler`.
- **Engine mutation:** on acceptance, order binds machine+operator; on refusal, state unchanged.
- **Scheduler/Night caller:** `createSchedulerSystem` every tick; `createMachinerySystem` nightly condition/fuel pass; `advanceWorkWindowNight` caches next-day flags.
- **Persisted state/invariants:** `workOrders[].machineId/operatorId/status/pausedReason`, `machines[].condition/fuelTankL/layUpYearIndex`; invariants after commit.
- **Observation/alert:** `capacityTruthView.governingConstraint` kinds (implement, tractor, crop-scope, fuel-buffer, crew, machine); specific refusal codes with `enablingTool`.
- **Ledger/NAV:** no cost on refusal; accepted orders post fuel/wear once.
- **Exact source symbols:** `machineCapabilityVerdict`, `operatorQualifiedForOperation`, `workWindowGateForOrder`, `headerCoversCrop`, `machineGrounded`, `isTrafficable`, `GROUNDED_CONDITION`, `FUEL_TANK_RESERVE_L`.

## Assessment

**Partial.** Every named worst-condition gate except the smoke/lightning work window is enforced before binding, with specific enabling tools. A queued order auto-dispatched during a restricted work window bypasses that gate (MO-07); tool activation and resume paths do not.
