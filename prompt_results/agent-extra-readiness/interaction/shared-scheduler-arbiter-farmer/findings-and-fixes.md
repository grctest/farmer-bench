# Findings and fixes — shared-scheduler arbiter

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — Medium: no cross-priority aging, so strict priority can starve an enterprise

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders:1234-1278` drains each priority bucket before the next (`:1248`), and `selectNextQueuedOrder:1401-1416` narrows wait-age rotation to orders with the *same priority and same enterprise* as the head (`:1409-1414`). `longestWaitingQueued:1374-1392` is never consulted for other priority classes.

**Live-caller chain:** `scheduler/index.ts#runScheduler:1063-1068` selects via `selectNextQueuedOrder` inside the dispatch while-loop; `sortWorkOrders` is also used at `:666,1363,1398,1472`. The only cross-class promotion is the capped Night bump at `index.ts:1972-1989` (`OVERDUE_BUMP_CAP = 7`, `carry-over.ts:57`), which requires a due date and a gap ≤ 7.

**Impact:** an undated low-priority order, or one more than 7 priority levels below a continuously fed higher-priority enterprise, never dispatches. The published "prioritized without starvation" promise does not hold for those orders.

**Fix:** make `selectNextQueuedOrder` consider age across the whole queue: e.g. pick the longest-waiting order once `queueWaitTicks` exceeds a published `STARVATION_THRESHOLD_TICKS`, or add a priority boost proportional to wait age without a hard cap, while preserving deterministic id tie-breaks. Keep `sortWorkOrders` for within-class ordering.

## F2 — Medium: preemption only displaces orders on the incoming machine

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1327-1360` filters on `order.machineId === incoming.machineId` (`:1342-1346`). `scheduler/index.ts#preemptQueuedOrder:1289-1325` passes a candidate's bound machine (`:1312-1316`) and is tried when `remainingSlots === 0 || machineId === undefined || operatorId === undefined` (`:1127-1137`).

**Impact:** when the scarce resource is crew slots rather than a specific machine, a higher-priority queued order cannot displace a lower-priority active order holding a different machine; the incoming order stays queued even though a more important order exists.

**Fix:** extend the preemption predicate to free whichever resource is short — select candidates bound to the same `operatorId` when `remainingSlots` is crew-bound, and generalize `preemptForHigherPriority` to accept an optional `operatorId`/resource kind in addition to `machineId`. Keep the requeue/`stale` behavior.

## F3 — Low: enterprise identity silently falls back to `fieldId`

**File/symbol:** both `sortWorkOrders:1253` (`order.enterpriseId ?? order.fieldId`) and `selectNextQueuedOrder:1412-1413` use `fieldId` as the enterprise key when `enterpriseId` is absent. `observe.ts#WorkOrderObservation:1184` publishes `enterpriseId` as optional.

**Impact:** two orders from the same enterprise on different fields are treated as different enterprises in the fairness rotation, so the agent's enterprise-level fairness expectation and the scheduler's unit of fairness diverge.

**Fix:** require work-order creation tools to stamp `enterpriseId` from the active domain (`active-domains.ts#activeDomains`), and emit a `MISSING_ENTERPRISE_ID` alert when an order lacks it; keep the `fieldId` fallback only for legacy orders.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | Strict priority with same-enterprise-only aging can starve low-priority work |
| F2 | Medium | Preemption is machine-bound; crew-slot contention never displaces lower priority |
| F3 | Low | `enterpriseId ?? fieldId` fallback changes the unit of enterprise fairness |
