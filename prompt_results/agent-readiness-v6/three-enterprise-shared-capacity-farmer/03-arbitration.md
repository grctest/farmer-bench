# 105 Stage 3 — Arbitration

Question: does the scheduler rank work orders deterministically across enterprises and queue losers with an actionable resume path?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | Work-order tools (`registry-work-orders.ts`, activation `registry-work-order-activation.ts`); orders carry `enterpriseId` (`work-orders.ts:367,468`) defaulting to `fieldId` at creation (:548) | Pass |
| Reachable | Creation binds a qualified machine/operator or queues (`createOperationWorkOrder`, `registry-work-orders.ts:1051+`); activation verdict shared with scheduler (`machineCapabilityVerdict`, lat scheduler#Activation parity) | Pass |
| Executed | `createSchedulerSystem` (`scheduler/index.ts:2018+`): Night automation → stale-pause cancel → dispatch. Dispatch order from `sortWorkOrders` callers (:745,1492,1527,1623) | Pass |
| Effective | `sortWorkOrders` (`work-orders.ts:1410-1454`): urgency sort (due, createdTick, id — :1400-1408), then priority-descending buckets, then **round-robin interleaving across enterpriseId queues** within each bucket (:1426-1452) — one enterprise cannot monopolise a priority class. `selectNextQueuedOrder` (:1587-1609) adds starvation guard: ≥40 ticks waiting dispatches longest-waiting first. `preemptForHigherPriority` (:1504-1544) requeues displaced orders (not paused-stranded) | Pass |
| Observable | Losers remain `queued` with position visible via scheduler tools; pause/resume decisions publish reasons/enabling tools (`carry-over.ts#autoResumeDecision`, lat scheduler#Carry-over and resume: closed window cancels, operator pause holds, gates hold with enabling tool) | Pass |
| Settled/durable | Paused orders auto-cancel at 21d (`AUTO_CANCEL_PAUSED_DAYS`, shared comparator night+resume paths); overdue priority bump capped at 7 | Pass |
| Repeatable | Resume re-validation each Night; second cycle re-enters same queue | Pass (runtime not probed) |

Limitation feeding F105-01: the tool layer never sets `enterpriseId` (creation passes no enterpriseId, `registry-work-orders.ts:1051-1075`), so interleaving granularity is per-field, not per-enterprise-of-record where two enterprises share a field.

**Stage verdict: Fully functional (source-verified). Runtime not re-probed.**
