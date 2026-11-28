# Delegation night

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Works (fails closed)  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Supervisor hierarchy:67` says the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed.

## What I checked against current source

- `advanceDelegationNight` (`delegation.ts:379-425`) fails critical unreviewed tasks unless a configured foreman auto-verifies above the review floor (source-verified).
- Live caller `labor-system.ts:686,791` ← `createLaborSystem` ← `runTick` (source-verified).
- The failure sets `status: 'failed'` but leaves `reviewState` undefined, which drives F1 (source-verified).

## Verdict

Works (fails closed).

## Related findings

F1, F2
