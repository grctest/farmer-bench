# Path 1 - Chore vs work order

Claim under test: `planChore` must not execute field operations reserved for the
scheduler (`lat.md/scheduler.md`, `lat.md/machinery-labor.md#Labor`).

## What the docs promise

- Chores are a direct phase allowance; work orders remain the capacity-bounded
  path for field operations (`lat.md/scheduler.md`, intro).
- One-off chores share the worker's daily 1.5x shift-hour cap with scheduled
  work (`lat.md/machinery-labor.md#Labor`).
- Chore hours are a real capacity claim (`lat.md/machinery-labor.md#Worker skill,
  authority, and standing rosters`).

## What the source does (source-verified)

- `assign_task` is registered in `src/farmbench/tools/registry/labor.ts:1116`
  (order 48.5, phase `M/A/E`), available only when external labour is allowed
  and an employed worker exists.
- Its `kind` must be a member of the closed `TASK_KINDS` union in
  `src/farmbench/engine/state/foundation-seams.ts:79` - labour chores such as
  `spray_guard`, `harvest_support`, `water_round`, `night_check` - not a
  `WorkOrderState.operation`.
- `planChore` (`src/farmbench/engine/task-assignments.ts:864`) looks the kind up
  in `TASK_KIND_SPECS`, refuses `milking` with `USE_MANAGE_LIVESTOCK`, scores the
  instruction, rolls attendance and enforces `workerWithinDailyShiftCap`
  (`task-assignments.ts:1053`).
- The `assign_task` handler writes only an instruction audit, a
  `TaskAssignmentState` ticket, worker seams (`choreHoursToday`, night
  exposure), worker fatigue/pay/morale and a notice. It never calls
  `createWorkOrder`, `activateWorkOrder` or any `apply*Completion` field
  handler.

## Observed state changes

`taskAssignments[]` grows, `instructionAudits[]` grows, `workerSeams[]` gains
chore hours for the absolute day, and the worker's `fatigue`, `payAccruedCents`
and `morale` move. No field, crop stand, inventory or ledger row is written by
the chore itself (source-verified).

## Rejection codes

- `UNKNOWN_TASK` - kind outside `TASK_KINDS`.
- `USE_MANAGE_LIVESTOCK` - the `milking` chore.
- `INSUFFICIENT_SKILL`, `NEEDS_SUPERVISION`, `OPERATOR_NOT_QUALIFIED`.
- `OPERATOR_EXHAUSTED` - daily shift-hour cap would be exceeded.
- `FOREMAN_NOT_AUTHORISED` - foreman re-delegating a non-allowlisted chore.

## Score effect

Indirect only: chore hours raise the overhead reserve (`02-duty-hours.md`), pay
and fatigue, and standby chores halve unattended-loss/drift odds
(`lat.md/engine-support.md#Timing and task assignment`). No NAV or field effect
is booked by the chore itself.

## Verdict

PASS (source-verified). Chores are structurally labour tickets; a field
operation cannot be expressed as one because the kind union and the spec table
contain no scheduler operation. The `spray`/`harvest_support` names describe
assist labour, not the field pass.
