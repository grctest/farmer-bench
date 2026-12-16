# Recovery window

Covers `lat.md/livestock.md#Apiary` (committed-artifact) against source (source-verified).

## Rule

`SPLIT_RECOVERY_DAYS` is 25 (`src/farmbench/engine/apiary-gates.ts:23`).
`splitRecoveryUntilTick(ticks, recoveryDays)` (`:126`) is
`ticks + recoveryDays × PHASES_PER_DAY`, and a colony with `lastSplitTick > ticks` is blocked
as "inside split recovery". The same window is also a season guard: a split is refused when
`day > 365 − recoveryDays`, so the daughter colony has time to recover before the year ends.

The catalog can override the recovery length through the optional
`requeening_recovery_days` rule passed from the handler's catalog context, so the number is
data-driven rather than hard-coded in the handler.

## Observed outcome

An immediate second split of the same colony is refused with a named blocker, even if the
colony is healthy and well fed.
