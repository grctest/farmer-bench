# Fail-closed probe — unreviewed critical delegation

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Partial: escrow held, ongoing pay not gated  
**Evidence:** source-verified

## What the design promises

Prompt section 3.6 asks that unreviewed critical delegation block payroll/scoring rather than silently change them.

## What I checked against current source

- Night 1: task flips to `failed`, `justFailedTaskIds` contains it, wages escrowed (`labor-system.ts:793-808,1048`) (source-verified).
- Night 2: task is already `failed`, so the diff is empty and `reviewFailedState` has no tasks (source-verified).
- `withheldPayCents` is released only by `verifyTask`; new accrued pay is not re-gated (source-verified).

## Verdict

Partial: escrow held, ongoing pay not gated.

## Related findings

F1
