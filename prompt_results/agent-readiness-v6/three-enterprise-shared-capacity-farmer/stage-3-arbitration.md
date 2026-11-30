# Stage 3 — Arbitration

**Verdict:** Fully functional. The scheduler ranks active work orders deterministically, queues capacity losers with an actionable resume path, and can preempt lower-priority work for a higher-priority queued order.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Deterministic sort | `src/farmbench/engine/scheduler/index.ts:667-669` (`sortWorkOrders`) | source-verified | pass |
| Capacity losers queued | `index.ts:710-715` (`queueWorkOrder(order,'phase_capacity')`) | source-verified | pass |
| Preemption by priority | `index.ts#preemptQueuedOrder:1302` (`order.priority < incoming.priority`, id tiebreak) | source-verified | pass |
| Overdue priority bump | `index.ts:1959-2002` | source-verified | pass |
| Resumable queue + fallback | `index.ts#requeueBlockedWorkOrder:1661`, enabling fallback `:1198-1213` | source-verified | pass |

## Complete trace

- **Exposed:** scheduler tools and work-order actions registered once; no shadow dispatcher found.
- **Reachable:** queued orders resume through `resumeWeatherPausedOrders` when weather/capacity clear.
- **Executed:** one `for (order of active)` loop decrements a shared `availableSlots`; zero slots queues the order, not drops it.
- **Effective:** arbitration is across all enterprises because the active list is farm-wide, not per-domain.
- **Observable/recoverable:** blocked completion returns a resumable queue with an enabling priced fallback (`index.ts:1198`).
- **Settled/durable:** queue and priority persist; overdue bump budget is bounded to avoid head-of-line pinning.
- **Repeatable/economical:** guard paths fail safe; economic reachability not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `capacityResourcesForState`, `generatorBurnForNight`, `ancillaryIncomeCents`, `computeNav`. Historical stage analysis above is retained.
