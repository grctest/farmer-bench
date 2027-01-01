# Stage 03 — Record cap

## Promise

The record list is capped at 400 newest entries (oldest dropped) with no scoring or finance side effect. The doc links `MAX_DELEGATION_RECORDS`.

## Observed

`src/farmbench/runner/delegation.ts` defines `const MAX_DELEGATION_RECORDS = 400` (module-private) and slices `records` to the last 400 in `persistDelegationRecord`.

Probe after 405 inserts:
```
records after 405 400 T-5 T-404
```
The oldest five (`T-0` … `T-4`) were dropped; `T-5` became the oldest and `T-404` the newest. Finance state was unchanged by the cap.

## Verdict

**Works; symbol is not exported.** The cap and drop order are correct. `MAX_DELEGATION_RECORDS` cannot be imported by an operator/tests to pin the documented limit.

## Fix

Export `MAX_DELEGATION_RECORDS` from `src/farmbench/runner/delegation.ts` (and add it to the ops surface if the API contract promises it).
