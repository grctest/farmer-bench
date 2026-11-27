# Stage 2 — Best and worst assignment and working conditions

**Stage verdict: Partially functional.** Spray, haul and machine-capability gates are enforced at activation and re-checked by the scheduler, but the operator's assigned `machine_operator` specialty min-skill is only consulted when a specialty is explicitly stored, and the haul CDL gate at activation trusts a caller-supplied distance.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| Spray needs both `sprayer_applicator` and `wps_handler` | `src/farmbench/engine/scheduler/index.ts:158-164,286-292`; `src/farmbench/tools/registry-work-order-activation.ts:216-252` | source-verified | Effective pass |
| Haul needs skill ≥0.5 and CDL or 150-mile exemption | `scheduler/index.ts#HAUL_MIN_SKILL:161,293-305`; `task-assignments.ts#cdlGateForHaul:274-304`, `#FARM_CDL_EXEMPT_MILES:174` | source-verified | Effective pass |
| Activation hard-codes `0.5` and accepts caller `distanceKm` | `registry-work-order-activation.ts:253-263,269-296` | source-verified | Reachable defect (EO-08) |
| Specialty gate only applies when a specialty is stored | `scheduler/index.ts#SPECIALTY_FOR_OPERATION:209-228`, `operatorQualifiedForOperation:264-274` | source-verified | Effective gap (EO-06) |
| Fatigued/injured operator is rejected with specific codes | `registry-work-order-activation.ts:199-215`; `labor.ts#workerAvailable:191-198` | source-verified | Observable pass |
| Cold start raises breakdown probability; calibration affects spray/planter efficacy and fuel | `src/farmbench/engine/machinery-system.ts:181-252,615-699`; `src/farmbench/engine/observe.ts:1433-1441` | source-verified | Partial (EO-10) |
| Machine capability/grounding gates binding | `scheduler/index.ts:1067-1113`; `registry-work-order-activation.ts:107-141` | source-verified | Executed pass |

## Full end-to-end trace

**Public tool / action + exact schema.** `activate_work_order` (generated schema; `work_order_id`/`workOrderId`, `machine_id`/`machineId`, `operator`/`operator_id`/`operatorId`, `attachmentId`, `headerId`, `distanceKm`/`distance_km`, `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`, dry_run) at `src/farmbench/tools/registry-work-order-activation.ts`; schema built by `registry.ts#fallbackInputSchema:242-256`. Creation-time spray gate also lives in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`.

**Registration / availability predicate.** Registered via `schedulerToolEntries`/work-order group (`tools/registry/scheduler.ts`, `registry-work-orders.ts`); phase `M/A/E`; state predicate only requires an existing work order (no hidden cert/cash state). Exported once; `providerVisibleTools` hides placeholders only.

**Handler.** `activate_work_order.invoke` (`registry-work-order-activation.ts:100-372`): machine existence/condition/delivery/binding, operator existence, owner vs hired fatigue/injury check, spray cert pair, haul skill and CDL gate, seed-licence and REI/label checks, then binds state.

**Engine mutation.** Writes `machineId`, `operatorId`, implement/header binding and status `active`/`reserved` onto the `WorkOrderState`; no per-order hours are charged at activation, so a rejected binding consumes no operator hours (`registry-work-order-activation.ts:100-106` returns `OK, alreadyScheduled` for already-bound orders).

**Scheduler / Night caller.** `runScheduler` re-checks `operatorQualifiedForOperation` for bound operators every tick (`scheduler/index.ts:481-547`), re-checks qualification for auto-dispatch (`index.ts:751-778,1100-1138`), and pauses with `operator_exhausted` or `operator no longer qualified`. `createSchedulerSystem` (`index.ts:1317+`) posts fuel/wear through `machinery-system.ts`. Night: `runNightDomainPasses` (`labor-system.ts:582-614`) advances reliability/performance/duty state.

**Persisted state + invariants.** `WorkOrderState` in `state.workOrders`; `assertUniqueIds` enforces unique bound machine/operator (`invariants.ts#assertUniqueIds:842-843`); worker skill/certs in `WorkerState`, specialty/exemption in `workerSeams`.

**Observation / alert.** `workOrderGateView` publishes `operatorQualified` and `operatorFatigue` (`observe-views.ts:1983-2014`); `readiness.crew.qualifiedOperations` enumerates every operation the operator can run (`observe-views.ts:1932-1934`); `infrastructure.machines[].coldStartRiskPct` surfaces cold-start risk (`observe.ts:1433-1441`).

**Ledger / NAV settlement.** Binding itself posts no wage; scheduler posts fuel/wear (`scheduler/index.ts#createSchedulerSystem`), and settlement flows to crop/inventory effects plus payroll (Stage 6). NAV reads machinery at condition-derived value (`scoring.ts`).

**Exact source symbols.** `scheduler/index.ts#operatorQualifiedForOperation:239`, `#SPRAY_REQUIRED_CERTIFICATION:158`, `#WPS_REQUIRED_CERTIFICATION:164`, `#HAUL_MIN_SKILL:161`, `#SPECIALTY_FOR_OPERATION:209`; `task-assignments.ts#cdlGateForHaul:274`, `#FARM_CDL_EXEMPT_MILES:174`; `registry-work-order-activation.ts#activateWorkOrder`; `workforce.ts#WORKER_SPECIALTIES:28`; `machinery-system.ts` cold-start/calibration passes.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

EO-06 (Medium), EO-08 (Medium), EO-10 (Low). See `findings-and-fixes.md`.
