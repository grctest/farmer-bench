# Stage 6 - Action

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `husbandry_task` dispatches the accepted `CARE_TASKS` (care.ts:18-35) through
  the livestock registry and settles a `care` record on the herd: hours, cash
  cost, health delta (care.ts:52-...), bounded to
  `MAX_CARE_TASK_RECORDS` = 20 per herd (`lat.md/community-welfare.md#Animal
  care`).
- `careTaskClaimedThisTick` prevents a duplicate claim from paying twice in the
  same phase, and worker-bound tasks record operator hours through the shared
  shift cap (`recordOperatorHoursWorked`).
- Owner capacity is checked for owner-run chores (`OWNER_OPERATOR_BANDS`,
  owner-hour limits), and a blocked capability names an enabling tool in the
  refusal.

## What is broken or missing

- The action is `husbandry_task`, but the readiness row's reason ids do not map
  to it (stage 3), so the agent must translate `inspection` -> `inspect` and
  cannot act on `feed_reserve_empty`/`water_reserve_empty` as such (it must
  choose `feed`/`water` or buy inputs).
- The tool does not accept the reason string, so a copy-paste from readiness is
  a validation error.

## Fix

- Accept readiness reason aliases in the handler (or publish the mapped task per
  reason), and include reserve-empty reasons with the concrete remedy
  (`feed`/`water` chore vs `buy_input`/water fill).
