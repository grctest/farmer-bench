# Path: chore versus work order

Scope: whether `planChore` can execute field operations reserved for the
scheduler. Docs: `lat.md/tool-domains.md#Work-order tools`,
`lat.md/scheduler.md#Capacity`.

## What a chore is

`planChore` (`src/farmbench/engine/task-assignments.ts:869-1125`) is a pure
planner: it validates a `TaskKind` against `TASK_KIND_SPECS`
(`:890-893`), rejects `milking` with `USE_MANAGE_LIVESTOCK` (`:897-908`),
requires auditable instruction text (`:909-919`), applies skill and
specialty/certification gates (`:920-1010`), rolls attendance (`:1012-1039`),
prices vague wording, onboarding, late arrival (`:1053-1057`) and enforces the
daily 1.5x shift cap (`:1058-1070`). It returns a `PlannedChore`; it never
mutates the farm.

The `assign_task` handler (`src/farmbench/tools/registry/labor.ts:1129`)
accepts only `TASK_KINDS` (`:1140-1165`,
`src/farmbench/engine/state/foundation-seams.ts:79-96`), refuses a fatigued,
injured or ill worker with `OPERATOR_EXHAUSTED` (`:1184-1208`), enforces foreman
allowlists (`:1209-1220`) and persists a task ticket plus pay/fatigue
(`:1301-1418`). It applies no field operation: there is no spray, plant or
harvest effect in the handler. A `spray_guard` ticket only affects drift
complaint odds when a real spray order settles
(`src/farmbench/engine/crop-interventions.ts:365-367`).

## Assessment

PASS for objective 1: a chore is a bounded ticket over chore kinds, not a back
door to scheduler field operations. The `spray`/`harvest_support` task kinds are
support chores, not the `spray_field`/harvest work-order operations. Note F2:
`planChore` itself does not check injury, illness or time off (the tool does),
so a future caller could bypass those checks.

Runtime behaviour not re-probed.
