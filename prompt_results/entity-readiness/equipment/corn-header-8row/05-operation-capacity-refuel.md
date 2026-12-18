# Stage 5 — Operation and capacity (6.1 m × 8 kph ceiling, operator, queue, refuel)

**Stage verdict: Fully functional**

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed. The High binding hole is tracked in stage 2 / stage 11; this stage verifies the work-order execution path itself.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| Harvest order binds qualified operator + combine | Pass | `registry-work-order-activation.ts` 273–284 operator existence/employment check; `checkMachineConfigure` mount gate; `state/invariants.ts` 954–961 requires machine+operator on active/reserved orders | source-verified |
| Scheduler queues with actionable activation | Pass | `tools/registry-work-orders.ts` 2721–2773 capacity vs compliance split (compliance refuse, capacity queue with `activate_work_order` hint); `maybeActivateCropWorkOrder` leaves harvest proposals with an activation hint (`tool-plumbing.md#Work-order variants`) | source-verified |
| 6.1 m / 8 kph set a real ceiling | Pass | `registry-work-orders.ts#capacityForOrder` 656–689 reads header catalog `working_width_m`/`working_speed_kph`; `planForZoneRequest` 690–707; `engine/crop-operations.ts#machinePhysicsForOrder` 384, applied at 1836 | source-verified |
| Header switch hours consumed | Pass | `machinery-configure.ts` 746–749 `switchHoursPending`; `scheduler/index.ts` 1092–1101 debits field hours; `HEADER_SWITCH_HOURS = 1` | source-verified |
| Integer bushel accounting / 56 lb test weight | Pass | `harvest.ts#harvestToInventory` 843–849 `Math.round` quantity and safe-integer guard; `realizedTestWeight` stamped on lot (`crop-completion-harvest.ts` 1442–1445); oilseed lb/bu conversion at 1054–1071 | source-verified |
| Idempotent completion / rollback on rejection | Pass | `crop-completion-harvest.ts` mint uses deterministic id `L-${order.id}`; `applyCombineLoss` skips `hasCombineLossApplied` lots; `invariants` + dispatcher rollback on non-OK envelope; `buy_machine` replay marker pattern shows the idempotency idiom | source-verified |
| Fuel burn reflects combine + header load | Partial (Low) | `machinery-system.ts#fuelRateLPerHour` 766–786 reads only combine catalog rate; header has no fuel rate/weight uplift — CH8-FUEL-LOAD | source-verified |
| Tank/unload/operator hours respect capacity | Pass | `grainTankCapacityBu` stamped on machines with that catalog field; `scheduler/index.ts` slip/fatigue capacity; `ownerHoursForState` 10 h sustainable / 12 h cap (`machinery-labor.md`) | source-verified |

## End-to-end trace

1. **Public tool / schema.** `create_harvest_work_order` / `createOperationWorkOrder` (work-order domain) accept `fieldId`, `machineId`, `headerId`, `cropId`/zone request, `mismatchOverride`, combine setting fields; `activate_work_order` binds machine/operator. `registry-work-order-harvest.ts#parseHarvestSettingFields` validates settings. **Class:** source-verified.
2. **Registration / availability.** `tools/registry.ts#TOOL_REGISTRY`; work-order variants split across `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`, `registry-work-orders.ts`; `maybeActivateCropWorkOrder` leaves harvest as proposals until capable equipment is free. **Class:** source-verified.
3. **Handler.** `createHarvestWorkOrder` validates header scope (`headerCompatibilityForCrop` 419–438), refuses an unknown header (412–417), refuses an out-of-scope header without `mismatchOverride` (424–436), stamps `headerMismatch: true` when acknowledged (503), and builds `effectData` with parsed settings. **Class:** source-verified.
4. **Engine mutation.** `crop-completion-harvest.ts#applyHarvestCompletion` derives hours/acres from `machinePhysicsForOrder`, reduces the lot by settings/lodging/stone loss, mints one deterministic lot, and settles pollination/shatter. **Class:** source-verified.
5. **Scheduler / Night caller.** `createSchedulerSystem` activation gates, capacity slots, `switchHoursPending` debit (1092–1101); `applyCombineLoss` Night pass at 666; `applyMachineWear`/breakdown roll at 400–529. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` checks active/reserved orders bind machine+operator (954–961), lot quantity finite/integer (1514–1577), duplicate order/lot ids rejected (1356–1376). **Class:** source-verified.
7. **Observation / alert.** Work-order result reports capacity plan, `queuePosition`/activation hint and enabling tools; `get_action_capacity` publishes machine/operator hours (`machinery-labor.md#Scheduler capacity and state invariants`). **Class:** source-verified.
8. **Ledger / NAV.** Work-order costs (fuel, wages) post via `scheduler/index.ts#postWorkOrderCosts` from catalog/shock/macro-aware `dieselQuoteCentsPerL`; harvested lot value flows into inventory NAV. A rejected order leaves cash/inventory unchanged because the dispatcher commits only an OK envelope. **Class:** source-verified.

## Resolved since prior audit

- No stage-5-specific prior resolution. The prior "operation/capacity" stage was Fully functional; this re-audit agrees on the execution path while flagging the Low fuel-load nuance.

## Findings

- **CH8-FUEL-LOAD** (Low, Open) — header adds no incremental burn; fix in `machinery-system.ts#fuelRateLPerHour`.

## Verdict rationale

Exposed, reachable (execution), executed, effective, observable, settled and durable all pass on the capacity/completion path. The one Low finding concerns fuel attribution, not the capacity ceiling itself. Fully functional (technical support); no runtime or profitability claim is made.

Back to the [pack index](README.md).
