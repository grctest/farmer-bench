# Qualification gate

## Scope

Does `operatorQualifiedForOperation` gate binding by skill and authority for the operation?

## Contract

- `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:275-405`) is the single engine predicate. It checks:
  - owner: fatigue >= 90 and the CDL gate for `haul`/`transport_machine`;
  - hired hand: employment, foreman blocklist, `workerAvailable` (injury/illness/time-off/fatigue < 90/shift band), `workerWithinDailyShiftCap`, spray-duty commitment, the annual field-work skill floor (`FIELD_WORK_MIN_SKILL`), the mapped `SPECIALTY_FOR_OPERATION` specialty and its `WORKER_SPECIALTIES` min skill, delegated spend authority, spray `sprayer_applicator` + `wps_handler` certifications, haul skill/CDL gate, and `equipmentOperationSafetyGate` (`equipment_training`).
- It is called from the live scheduler's active-order loop (`src/farmbench/engine/scheduler/index.ts:956`), queue dispatch (`1298`, `1311`, `1333`, `1373`, `1383`), paused-order resume (`1830`, `1932`, `1942`, `2273`), `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts:536`), `resume_work_order` (`src/farmbench/tools/registry/scheduler.ts:1374`), delegated dispatch (`src/farmbench/tools/registry/delegation.ts:300`) and the observation gate view (`src/farmbench/engine/observe-views.ts:3050`).
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` and `lat.md/scheduler.md#Scheduling loop` describe this contract.

## Runtime evidence (seed 1)

Probes: `probes/probe-gates.seed1.ts|out`, `probes/probe-orientation.seed1.ts|out`, `probes/probe-queue.seed1.ts|out`.

- A freshly hired `machine_operator` (skill 1.22, no `equipment_training`) had `qualifiedOperations` that excluded every machine operation until the paid exam succeeded.
- After `manage_workforce action=certify certification=equipment_training`, the same worker's `qualifiedOperations` contained 24 operations (including `till`, `harvest`, `plant`).
- `activate_work_order` with the unqualified worker returned `REGULATORY_BLOCK` with `required: "equipment_training"` and `enablingTool: "manage_workforce"`; the order stayed `proposed`.
- The dispatch tick with that unqualified operator named on the queued order did **not** bind them — it bound the qualified owner instead (`operatorAfterTick: "W-owner"`).
- In `probe-queue.seed1.out` the owner was deliberately fatigued, so the qualification matrix was `owner_spray: false`, `tiller_spray: false`, `owner_till: false`, `tiller_till: true`; the eligible till order bound to `W-TILL` and the spray order stayed queued.

## What works

- Qualification is enforced before binding in the tool path (activation), in the live scheduler's queue dispatch, and on every active tick (an operator who loses qualification is paused).
- The gate is also enforced on resume and delegation (`resume_work_order`, `delegate_work_order`), so there is no back-door binding path that bypasses it.
- Refusals are structured: skill/specialty/certification codes name the enabling tool (`manage_workforce`).

## What is missing

- `get_observation`'s `crewReadiness[].qualifiedOperations` calls `operatorQualifiedForOperation(state, worker.id, operation)` without an `order`, so the per-order `withinSpendAuthority` cost check is not reflected in that summary list. The real binding predicate still calls the order-aware form.
- `operatorQualifiedForOperation` treats a fresh queued order's `order.lastProgressHours ?? 0` as its requested daily-cap hours, so the 1.5x daily cap is invisible on first bind; see [03-fatigue-gate.md](03-fatigue-gate.md) and Finding F2.
- Dispatch does not emit a distinct "operator not qualified" notice for a specific ineligible hand; it falls back to another qualified operator or emits the generic `CAPACITY_SHORTFALL`. This is acceptable but less direct for an agent trying to fix the roster.

## Verdict

**Works.** `operatorQualifiedForOperation` gates skill, specialty, certification, daily rest and spend authority live across activation, dispatch, resume and active re-check.

