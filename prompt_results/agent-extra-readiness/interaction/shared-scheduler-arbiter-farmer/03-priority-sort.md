# Stage 3 — Priority sort

`sortWorkOrders` must order by priority through the comparator the live scheduler uses, and must break ties fairly across enterprises.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop` says "Dispatch order comes from deterministic `sortWorkOrders` priority."

## Source-verified

- `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1216-1232` sorts by descending `priority`, then earliest `dueDay` (missing = `Infinity`), then `createdTick`, then `id` — a total, deterministic order.
- `sortWorkOrders:1234-1278` then buckets by priority (`:1238-1246`), iterates buckets high-to-low (`:1248`), and within each bucket **round-robins by enterprise** (`:1250-1275`): it groups on `order.enterpriseId ?? order.fieldId`, keeps insertion order of first encounter, and takes one order per enterprise per pass via cursors. So a low-priority enterprise is not blocked by another enterprise *within the same priority class*.
- Live callers: `scheduler/index.ts:666` (active orders), `:1363`, `:1398`, `:1472` (Night/resume loops), `scheduler/carry-over.ts:370` (paused queue), and `selectNextQueuedOrder:1407`. So the comparator used for dispatch is the same one published as a helper.

## Verdict

**Functional within a priority class.** Cross-class fairness is not in this helper; see Stage 7 and F1.
