# Power gate

**Audit lens:** night asset effects farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/land-water.md#Farm utilities` and `lat.md/scheduler.md#Capital automation` require power before an asset acts.

## What I checked against current source

- `automation.ts:601` refuses a bound asset when `!powerAvailable(next) || !automationLoadWithinBackup(next)` and records `power_unavailable` (source-verified).
- `:547` applies the same gate to the pivot/non-rule path (source-verified).
- `powerAvailable` is also used by farm-security, herd-work and scoring, so one authority governs all (source-verified).

## Verdict

Works.

## Related findings

F1 (notice text)
