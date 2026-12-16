# Stage 2 - Care status source

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/care.ts#careStatus` (care.ts:400-451) computes from the persisted care ledger only:

- days since fed/watered/bedded/vet/inspection (`daysSince*`, care.ts:360-405);
- per-reason health penalties: feed up to 2/day after 1 day, water up to 3/day,
  bedding 0.25 after 7 days, vet 0.5 when health < 70 and vet older than 7 days
  (care.ts:408-428);
- `neglected = healthPenaltyPerDay > 0`, rounded penalty, and a `reasons` list;
- reserve gaps (`feed_reserve_empty`, `water_reserve_empty`) widen reasons
  without changing penalties or `neglected` (care.ts:429-438);
- `hasLedger` distinguishes a herd with no ledger (care.ts:441).

`herdIsNeglected` and the welfare bedding component read the same function
(care.ts:453-456; `lat.md/community-welfare.md#Animal care`), so neglect is one
derived truth. It reaches observation in `herdCare` (observe-views.ts:4748-4804).

## What is broken or missing

- `reasons` mixes *overdue-by-ledger* reasons (`feed`, `water`, `bedding`,
  `vet`, `inspection`), *scheduled* reasons (`pen_cleaning_due`), and
  *stock-level* reasons (`feed_reserve_empty`, `water_reserve_empty`) in one
  string list, with no class or per-reason day.
- `lastInspectionDays === null` (never inspected) never yields an `inspection`
  reason, even though an inspection is overdue from day one by construction.

## Fix

- Return typed reasons `{ kind, task, dueDay, severity }` from `careStatus`
  (keeping the string list for compatibility), and treat a never-recorded
  inspection as due.
