# Stage 5: Activation gate

Does `maybeActivateCropWorkOrder` activate only when a slot is bound?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Called by planting/lime/harvest tools |
| Reachable | Yes | Tool handlers |
| Executed | Yes | Every order activation |
| Effective | Yes | Binds machine+operator or queues |
| Observable | Yes | `workOrderStatus`, `queuedReason` |
| Settled | Yes | Order persisted active or queued |
| Repeatable | Yes | Deterministic |

## Trace

- Entry: `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2614-2634`)
  delegates to `activateCropWorkOrderCore`.
- Core queue decision: pure capacity failures are queued
  (`registry-work-orders.ts:2597-2611`), and the underlying
  `activateOperationWorkOrder` queues when machines or schedulable crew are exhausted
  (`registry-work-order-activation.ts:1060-1080`).
- Machine/operator uniqueness: `MACHINE_BUSY`/`OPERATOR_BUSY` guards
  (`registry-work-order-activation.ts:1033-1054`).
- Callers: `registry-work-order-planting.ts:1562,2104`,
  `registry-work-order-lime.ts:190`, `registry-work-order-harvest.ts:606,944`.
- Source symbol: `maybeActivateCropWorkOrder` (`registry-work-orders.ts:2614`).
- Evidence class: source-verified.

## Verdict

Functional. Activation requires a bound machine/operator; otherwise the order is queued.
