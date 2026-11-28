# Stage 3 — Priority sort

Is `sortWorkOrders` the comparator the live scheduler uses, and does it break ties fairly?

## Intent (docs)

`lat.md/scheduler.md#...`: "Dispatch order comes from deterministic `sortWorkOrders` priority."

## Source-verified

- `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders:1234-1278`: orders are grouped by descending priority (`:1248`) and, **within** a priority bucket, round-robined across enterprise keys using `order.enterpriseId ?? order.fieldId` (`:1253-1275`). **[source-verified]**
- Live callers: `scheduler/index.ts:666,1064 (via select),1363,1398,1472`. **[source-verified]**

## Verdict

**Comparator is live and fair within a class.** The remaining defect is cross-class starvation (F1) and the `fieldId` fallback (F3); the sort itself is not dead code.
