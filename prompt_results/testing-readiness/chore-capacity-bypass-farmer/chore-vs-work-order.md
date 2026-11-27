# Chore vs work order — chore-capacity-bypass farmer

## Verdict

**Guarded.** `planChore` only accepts chore-kind tasks; field operations reserved for the scheduler are not reachable through it.

## Design intent (lat.md)

- `lat.md/tool-domains.md#Work-order tools` (`:41-45`) groups create/activate/pause/resume/cancel/terminate work-order handlers separately from chore tools.
- `lat.md/scheduler.md#Work orders` (`:9-13`) says work orders track field operations and that "feeding, watering and herd-work tools still mutate herd state directly rather than creating a work order, so those chores bypass this capacity accounting" — the documented chore/work-order boundary.
- `lat.md/error-model.md#Validation boundaries` (`:33-39`) requires boundary failures to become explicit rejections, never partial state.

## Source verification (source-verified)

- `src/farmbench/engine/task-assignments.ts:748-772` — `planChore` looks up `TASK_KIND_SPECS[input.kind]` and returns `{ok:false, code:'UNKNOWN_TASK', data:{kind}}` when absent. Only the published chore kinds are valid; there is no `operation`/`spray`/`plant` field accepted by the function.
- `src/farmbench/engine/task-assignments.ts:773-921` — remaining checks are instruction text, skill floor, escalation, attendance/ramp/pay/fatigue — no field-operation dispatch occurs.
- `src/farmbench/tools/registry/labor.ts` exposes this through `assign_task` with the same kind table; a field operation must go through `plant_field`/`spray_field`/`create_work_order` etc. (`lat.md/tool-catalog.md#Field and animals:19-23`).
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` enumerates field operations separately from `TASK_KIND_SPECS`, so the two vocabularies do not overlap.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** calling `planChore` with a field-operation kind → `UNKNOWN_TASK`, no task assignment created, no pay/fatigue recorded. A valid chore kind creates a `PlannedChore` with `effectiveHours`, `payCents`, `fatigueGain` and a work-quality score (`:943-960`).
- **Rejection codes:** `UNKNOWN_TASK`, `VALIDATION_ERROR` (blank instruction), `INSUFFICIENT_SKILL`, `AUTONOMY_POLICY_BLOCKED`-style contact requirement.
- **Score effect:** none on rejection; a valid chore charges real hours/pay and feeds fatigue and conduct telemetry.

## Gap

No functional gap on the boundary itself. The residual capacity concern is about *valid* chores consuming time without reducing field-work capacity — see `duty-hours.md`.

## Fix direction (prose only)

None required. Optional: include the list of valid chore kinds in the `UNKNOWN_TASK` rejection `data` so an agent can correct the call in one step.
