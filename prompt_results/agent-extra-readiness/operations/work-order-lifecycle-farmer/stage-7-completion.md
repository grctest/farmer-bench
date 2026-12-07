# Stage 7: Completion

Does `completeWorkOrder` settle exactly once and fix the order as terminal?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Exported publicly |
| Reachable | Yes | Scheduler verify path; public API |
| Executed | Yes | On coverage-complete orders |
| Effective | Partial | Raw `TypeError` for <100% |
| Observable | Yes | Status `complete` |
| Settled | Yes | Machine/operator released |
| Repeatable | Yes | Idempotent when complete |

## Trace

- Implementation: `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1437-1450`).
  - `if (order.progressPct < 100) throw new TypeError('cannot complete a work order below 100%');`
    (`work-orders.ts:1438-1440`) ← F03-1.
  - Idempotent early return when already complete (`work-orders.ts:1441`).
  - `assertTransition(order, 'complete')` (`work-orders.ts:1442`).
  - Releases `machineId`/`operatorId`, stamps `lastMachineId` (`work-orders.ts:1443-1449`).
- Callers: scheduler verify path `src/farmbench/tools/registry/scheduler.ts:837,876`; guarded
  closure calls at `work-orders.ts:1161,1293`.
- Public: `src/farmbench/public/engine-operations.ts:194`.
- Error classification: `TypeError` → `HARNESS_ERROR`, `harness: true`
  (`src/farmbench/tools/tool-codes.ts:942-955`).
- Source symbol: `completeWorkOrder` (`work-orders.ts:1437`).
- Evidence class: source-verified.

## Verdict

Partial. Settlement is single and terminal, but the sub-100% guard escapes as a harness fault
rather than a domain error (F03-1).
