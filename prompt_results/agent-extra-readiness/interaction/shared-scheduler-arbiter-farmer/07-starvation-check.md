# Stage 7 — Starvation check

With strict priority, do late-submitted or low-priority enterprise orders eventually run?

## Intent (docs)

`lat.md/scheduler.md#Carry-over and resume`: unserved orders survive to later ticks; lens promise: "prioritized without starvation".

## Source-verified

- Priority buckets are drained in descending order (`work-orders.ts:1248`); `selectNextQueuedOrder` rotates only within the head's priority+enterprise (`:1409-1414`). **[source-verified]**
- The only cross-class promotion is the capped Night overdue bump: `scheduler/index.ts:1973,1987` with `OVERDUE_BUMP_CAP` (7) from `carry-over.ts:57`; it requires a due date within the bump gap. **[source-verified]**

## Verdict

**Promise fails for two cases.** An undated low-priority order, or one more than 7 priority levels below a continuously fed higher enterprise, never dispatches. Finding F1, Medium.
