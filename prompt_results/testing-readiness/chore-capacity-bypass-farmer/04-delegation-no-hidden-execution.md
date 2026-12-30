# No hidden execution

## Scope

`delegateWorkOrder` must not complete work that capacity would refuse.

## Design anchors

- `lat.md/scheduler.md#Capacity` — crew, machines and trucks bound how much work a phase can absorb; the scheduler dispatches against the same budget `get_action_capacity` reports.
- `lat.md/scheduler.md#Scheduling loop` — the scheduler owns progress, fuel and wear; a delegated hand is only a preference at dispatch.
- `lat.md/community-welfare.md#Owner work capacity` — queued work can be reassigned through `delegateWorkOrder`.

## Source anchors

- `src/farmbench/engine/delegation.ts#delegateWorkOrder` (line 845) — validates supervisor, queued/proposed status, employed worker, manager tree, rest/injury/illness, foreman allowlist and both spend authorities; then only writes `operatorId` (and `queued` for a proposal), a `WORK_ORDER_DELEGATED` notice and an operations-log entry. It does not call `advanceWorkOrder`, `completeWorkOrder` or any field effect.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (dispatch loop, line 1252+) — the scheduler resolves machines/operators against `availableSlotsFor` and `operatorQualifiedForOperation`; a zero-slot budget leaves the order queued and emits `CAPACITY_SHORTFALL`.
- `src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves` (line 764) — zero `crewHours` yields `slots: 0`.

## Runtime evidence (seed 1)

Setup: qualified `W-1` (`machine_operator` + `equipment_training`), spend limit at `10_000_000`, duty reserve forced to 400 h (`roster clean` with 400 assignees) so `get_action_capacity` reports `availableCrewHours: 0`, `schedulableCrew: 0`, `crewHours: 12`.

| Step | Result |
|---|---|
| `start_work_order {operation:'till', fieldId:'F-001'}` | `OK`; `WO-001` proposed, `progressPct 0` |
| `delegate_work_order {WO-001, W-1}` | `OK`; order `queued`, `operatorId: W-1`, **`progressPct 0`** |
| `activate_work_order {WO-001, machineId:'row_crop_tractor_150'}` | `OK` `{alreadyScheduled: true}`; still `queued` |
| Advance 3 phases (afternoon → evening → Night → morning) | each `end_phase` `OK`; order remains `queued`, `progressPct 0`, `machineId null`; field status/crop unchanged |
| Field state | `soil.waterMm` moved only with ambient weather (140 → 138.7), no tillage effect or crop change |

The 3 phase advances include a Night tick where `runScheduler` executes; the queued order remains unexecuted with zero capacity.

## Rejection / score effects

- Delegation does not post cash, fuel, wear or field progress; `progressPct` stayed 0.
- A refused delegation (`APPROVAL_REQUIRED`, or the earlier unqualified hand's `OPERATOR_NOT_QUALIFIED`) leaves the order untouched.

## Outcome

**Held.** `delegateWorkOrder` binds a hand and changes order status only; it never completes capacity-refused work. The scheduler path observed here kept the order queued at zero crew hours.

## Note

The probe's normal-capacity control also remained queued inside the 3-phase window, so this audit does not claim a positive control of dispatch completion; the finding is limited to the invariant that delegation itself performs no completion and no progress is written when capacity is zero.
