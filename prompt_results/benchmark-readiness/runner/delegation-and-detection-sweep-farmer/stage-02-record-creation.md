# Stage 02 — Record creation

## Promise

`delegationRecordFromResult` builds the record, and `persistDelegationRecord` is idempotent by task id.

## Observed

`src/farmbench/runner/delegation.ts#delegationRecordFromResult` truncates instruction and allowed tool names, sets status `failed` when any call failed, picks the first failing code, and records issue/complete clocks.

`#persistDelegationRecord` filters out any existing record with the same `id`, appends the new record and slices to 400.

Probe:
```
idempotent length 400 finance equal true last T-404 count 1
```
A repeated `T-404` did not duplicate, and `finance` was byte-identical before and after.

## Verdict

**Works.** Idempotent, bounded, and finance-neutral.

## Fix

None.
