# Findings and fixes — shared-scheduler arbiter

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with its live-caller chain. **[source-verified]** throughout; no runtime probe was possible for full work-order dispatch (no `bun`).

## F1 — Medium: no cross-priority aging, so strict priority can starve an enterprise

`src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders:1234-1278` drains each priority bucket before the next (`:1248`). `selectNextQueuedOrder:1401-1416` narrows wait-age rotation to orders with the *same priority and same enterprise* as the head (`:1409-1414`); `longestWaitingQueued:1374-1392` is never consulted for other priority classes. **[source-verified]**

**Live-caller chain:** `scheduler/index.ts#runScheduler:1064` selects via `selectNextQueuedOrder` inside the dispatch while-loop; `sortWorkOrders` is also used at `:666,1363,1398,1472`. The only cross-class promotion is the capped Night bump at `index.ts:1973-1987` (`OVERDUE_BUMP_CAP = 7`, `carry-over.ts:57`), which requires a due date and a small gap.

**Impact:** an undated low-priority order, or one more than 7 priority levels below a continuously fed higher-priority enterprise, never dispatches. The published "prioritized without starvation" promise does not hold.

**Fix:** make `selectNextQueuedOrder` consider age across the whole queue: pick the longest-waiting order once `queueWaitTicks` exceeds a published `STARVATION_THRESHOLD_TICKS`, or add an unbounded age-based priority boost, while preserving deterministic id tie-breaks. Keep `sortWorkOrders` for within-class ordering.

## F2 — Medium: preemption only displaces orders on the incoming machine

`src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1327-1360` filters on `order.machineId === incoming.machineId` (`:1342-1346`) and declines entirely when `incoming.machineId === null` (`:1334-1336`). `scheduler/index.ts#preemptQueuedOrder:1289-1325` passes a candidate's bound machine (`:1312-1316`) and is tried when `remainingSlots === 0 || machineId === undefined || operatorId === undefined` (`:1128-1137`). **[source-verified]**

**Impact:** when the scarce resource is crew slots rather than a specific machine, a higher-priority queued order cannot displace a lower-priority active order holding a different machine; the incoming order stays queued despite a more important order existing.

**Fix:** extend the preemption predicate to free whichever resource is short — select candidates bound to the same `operatorId` when `remainingSlots` is crew-bound — and generalize `preemptForHigherPriority` to accept an optional `operatorId`/resource kind. Keep requeue/`stale` behavior.

## F3 — Low: enterprise identity silently falls back to `fieldId`

Both `sortWorkOrders:1253` (`order.enterpriseId ?? order.fieldId`) and `selectNextQueuedOrder:1412-1413` use `fieldId` as the enterprise key when `enterpriseId` is absent; `work-orders.ts#queueWorkOrder:517` stamps that fallback at creation. `observe.ts#WorkOrderObservation:1184` publishes `enterpriseId` as optional. **[source-verified]**

**Impact:** two orders from the same enterprise on different fields are treated as different enterprises in the fairness rotation, so the agent's enterprise-level expectation and the scheduler's fairness unit diverge.

**Fix:** stamp `enterpriseId` from the active domain (`active-domains.ts#activeDomains`) in every work-order creation tool and emit `MISSING_ENTERPRISE_ID` when absent; keep the `fieldId` fallback only for legacy orders.

## Now fixed (removed from open findings)

- None. No recent commit (`d65e9624`, `b22a8a34`) changed the arbitration helpers; all three findings remain live.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | Strict priority with same-enterprise-only aging can starve low-priority work |
| F2 | Medium | Preemption is machine-bound; crew-slot contention never displaces lower priority |
| F3 | Low | `enterpriseId ?? fieldId` fallback changes the unit of enterprise fairness |
