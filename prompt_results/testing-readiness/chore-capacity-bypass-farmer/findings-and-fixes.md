# Findings and fixes - chore-capacity-bypass farmer

Ranked by severity. Evidence is source-verified in this checkout unless labelled
otherwise. No runtime probe was possible: Bun is not installed here.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Medium | `lat.md/tools.md#Dispatcher sessions` says `invokeBatch` rolls back state and transcript on the first failure, but `src/farmbench/runner/dispatcher.ts#invokeBatch` now applies calls independently (matching the CHANGELOG entry). An agent or auditor trusting the doc would expect a rejected call to discard earlier effects in the batch. | Rewrite that sentence in `lat.md/tools.md` to: calls apply independently in order; each call is individually atomic; only the three-strike/idempotency bookkeeping is monotonic. Keep the `SessionMutableSnapshot` description scoped to snapshot/restore uses that remain. |
| F2 | Low | `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` is not reserve-magnitude-aware: with `reserveHoursPerDay > 0` it returns `max(1, effectiveCrew - 1)`, so a duty roster consuming more hours than a phase has still reports one slot. It is exported on the public barrels but has no dispatch caller (dispatch uses `crewSlotsAfterReserves`). | Either delete it from `src/farmbench/public/engine-operations.ts` and `src/farmbench/public/engine.ts`, or add a `@deprecated` note in its docstring pointing at `crewSlotsAfterReserves`, and add a unit test asserting `crewSlotsAfterReserves` returns 0 when reserve hours exhaust the phase. |
| F3 | Low (design note) | `src/farmbench/engine/workforce.ts#withinSpendAuthority` returns `true` when the worker has no `spendLimitCents` seam, so an unconfigured delegate has unlimited authority; only an explicitly set limit constrains it. The cap (`MAX_SPEND_AUTHORITY_CENTS`) prevents an "enormous" limit but not an absent one. | If default-deny is desired, seed a default limit for foremen at hire and document it in `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`; otherwise document the unset-means-unlimited rule explicitly so it is a stated choice. |
| F4 | Info | Chore kinds `spray` and `harvest_support` sound like field passes but are labour tickets only (`src/farmbench/engine/task-assignments.ts#planChore`); journal readers could misread them as executed field work. | Optional: rename the player-facing labels in `src/_astro/src/game/tool-labels.ts` / action hints to "spray assistance"/"harvest support labour" - no engine change. |

## What held

- Chores cannot execute scheduler operations (closed `TASK_KINDS`, no field writes).
- Duty hours enter the overhead reserve and clamp schedulable hours at zero.
- Spend limits are capped and over-limit delegation returns `APPROVAL_REQUIRED`
  for both manager and worker.
- Delegation binds an operator only; dispatch remains the capacity authority.
