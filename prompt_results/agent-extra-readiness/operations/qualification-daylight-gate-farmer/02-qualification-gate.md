# Qualification gate

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Works (logic), gap in reasons  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Scheduling loop:45` promises certification gates, specialty mapping and skill floors inside dispatch.

## What I checked against current source

- `operatorQualifiedForOperation` (`scheduler/index.ts:270-394`) enforces owner availability, hired employment, foreman blocklist, skill floor, mapped specialty, spray cert pair, spend authority and CDL (source-verified).
- Live callers: activation (`registry-work-order-activation.ts:456`), delegation (`registry/delegation.ts:297`), animal-care (`registry/animal-care.ts:1866`), livestock (`registry-livestock.ts:995`), observation and 8 dispatch sites (source-verified).
- No caller can retrieve *which* predicate failed (source-verified).

## Verdict

Works (logic), gap in reasons.

## Related findings

F1, F4, F5
