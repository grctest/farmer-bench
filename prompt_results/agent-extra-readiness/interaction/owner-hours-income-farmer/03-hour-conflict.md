# Stage 3 - Hour conflict

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`
  (ancillary-income.ts:83-90) is a strict `offFarmHours > ownerHoursAvailable`
  check, rejecting exactly over the allowance.
- The handler calls it before any posting and returns `CAPACITY_EXCEEDED` with
  `ownerHours`/`ownerHoursAvailable` and the original state, so no income is
  posted on rejection (finance.ts:2888-2899).
- The check runs for wage-only work (`offFarmHours > 0`) and for any call that
  explicitly supplies `ownerHours`.

## What is broken or missing

- The allowance is a local literal `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`
  (finance.ts:172), not `OWNER_OPERATOR_BANDS.maxHoursPerDay` from the labour
  catalog (`src/farmbench/engine/labor.ts`, labor.ts:514-517) and not the
  remaining hours from `ownerHoursForState` (capacity.ts:549-567). Two owner-hour
  authorities can therefore disagree after a catalog change.
- The check is skipped when `ownerHours` is omitted and `offFarmHours` is 0 -
  which is exactly a custom-work call. `ownerHours` then defaults to `units +
  offFarmHours` (finance.ts:2889), but the guard's condition
  `(input.ownerHours !== undefined || offFarmHours > 0)` is false
  (finance.ts:2890-2891), so a multi-unit custom job bypasses the 12-hour limit.
- Already-worked owner hours are not subtracted: the limit is per call, not per
  day, so repeated calls each get 12 hours.

## Fix

- Derive the allowance from one authority (`OWNER_OPERATOR_BANDS.maxHoursPerDay`
  minus `ownerHoursUsed`, floored at zero) and always run the conflict check on
  the resolved `ownerHours` value, not on whether an argument was supplied.
