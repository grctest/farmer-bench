# Stage 7 — Starvation check

With strict priority, late-submitted or low-priority enterprise orders must eventually run rather than being starved forever.

## Intent (docs)

Prompt lens: "multi-enterprise work orders are prioritized without starvation"; `lat.md/scheduler.md#Carry-over and resume` documents a bounded overdue priority bump.

## Source-verified analysis

- `sortWorkOrders` (`work-orders.ts:1234-1278`) iterates priority buckets high-to-low and drains a bucket completely before moving to the next (`:1248`, `:1263-1275`). Round-robin applies **inside** a bucket only.
- `selectNextQueuedOrder` (`work-orders.ts:1401-1416`) takes the head of that sorted list and rotates only among same-priority, same-enterprise orders (`:1409-1414`). Therefore a queued order at priority p < p_max cannot be selected while any priority p_max order remains queued, regardless of how long it has waited.
- The only cross-class promotion is the Night overdue bump: `scheduler/index.ts:1972-1989` increments `priority` by 1 per night up to `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:57`) for orders with a dated due day that are overdue. Orders without `dueDay` (`null`) or with a gap larger than 7 never reach the top class.
- Preemption (`work-orders.ts:1327-1360`) is driven by incoming priority, so it reinforces the strict hierarchy rather than equalizing it.

## Verdict

**Partially functional.** Enterprise fairness is real within a priority class and dated overdue work is promoted up to +7; but the literal "without starvation" guarantee fails for an undated or >7-gap low-priority order while a higher-priority enterprise keeps the queue fed. F1.
