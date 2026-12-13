# Findings and fixes

Ranked by severity for the chore-capacity-bypass strategy. Evidence is
source-read only; runtime behaviour was not re-probed.

## F1 - MEDIUM - an unset spend limit means unlimited authority

- **Where:** `src/farmbench/engine/workforce.ts:945-956` (`limit === undefined`
  returns true), enforced at `src/farmbench/engine/delegation.ts:725-731` and
  `src/farmbench/engine/scheduler/index.ts:368-376`.
- **What:** `setSpendLimit` caps an explicit limit at 10,000,000 cents
  (`workforce.ts:68`, `:860-862`), but no default limit is seeded at hire or
  delegation. A delegate with no seam passes every authority check, so the
  expected `APPROVAL_REQUIRED` never fires for an "enormous" order.
- **Fix:** decide the policy and encode it: either seed a finite default
  `spendLimitCents` for each hired worker, or make `withinSpendAuthority` treat
  an absent limit as zero for non-owner operators (with an explicit owner
  bypass), and document it in `lat.md/community-welfare.md#Owner work capacity`.

## F2 - LOW - `planChore` does not check injury, illness or time off

- **Where:** `src/farmbench/engine/task-assignments.ts:869-1125`; the tool-level
  guard is `src/farmbench/tools/registry/labor.ts:1184-1208`.
- **What:** the planner enforces the daily shift cap (`:1058-1070`) but not
  `workerAvailable`. The `assign_task` handler checks first, so the current
  path is safe; a second caller of `planChore` would not be.
- **Fix:** call `workerAvailable(worker, effectiveHours)` inside `planChore`
  (or return `OPERATOR_EXHAUSTED`) so the planner is self-guarding.

## F3 - LOW - duty reserve is capped at one slot in `schedulableCrewSlots`

- **Where:** `src/farmbench/engine/scheduler/capacity.ts:700-713`.
- **What:** any positive reserve reduces slots by at most one, regardless of
  how many crew hours the standing-duty roster claims. The full claim is
  enforced through the phase hour budget (`:620-628`, reserve composed at
  `:561`), which the lat doc describes as intended ("reduces crew hours, not
  the headcount"). Report it so a caller does not mistake the slot count for
  full duty coverage.
- **Fix:** none required; if slot-level feedback is wanted, derive slots from
  `crewHoursAfterReserves`.

## F4 - INFO - `setSpendLimit` does not require employment or a foreman role

- **Where:** `src/farmbench/engine/workforce.ts:850-873`.
- **What:** any known worker id can be given a limit; it does not require
  `employed` or a supervisory role. Limits are read for both managers and
  workers, so this is a policy question rather than a bypass.

## Verified paths (no finding)

- Chore kinds and ticket-only effects:
  `src/farmbench/engine/task-assignments.ts:890-908`,
  `src/farmbench/tools/registry/labor.ts:1140-1165`.
- Delegation binds but does not progress work:
  `src/farmbench/engine/delegation.ts:686-779`.
- Duty hours reach the capacity reserve:
  `src/farmbench/engine/workforce.ts:905-913`,
  `src/farmbench/engine/scheduler/capacity.ts:561`.
