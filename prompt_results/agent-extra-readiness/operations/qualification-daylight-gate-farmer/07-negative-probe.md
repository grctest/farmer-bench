# Negative probe — unqualified/fatigued binding

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Works (order stays queued)  
**Evidence:** source-verified

## What the design promises

Prompt section 3.7 asks that an unqualified or fatigued operator leave the order queued, not bound.

## What I checked against current source

- At `scheduler/index.ts:1127-1204`, when no qualified operator is found the order is not advanced and a single `CAPACITY_SHORTFALL` notice is emitted (source-verified).
- Activation refuses earlier with its own gate (`registry-work-order-activation.ts:456`) (source-verified).
- The refusal reason is generic, so the probe cannot distinguish unqualified from no-free-machine (source-verified).

## Verdict

Works (order stays queued).

## Related findings

F1, F4
