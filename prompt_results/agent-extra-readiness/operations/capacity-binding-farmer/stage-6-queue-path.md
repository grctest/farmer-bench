# Stage 6: Queue path

Does a QUEUED order hold its place without spending seed?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `QUEUED` result / queued status |
| Reachable | Yes | Capacity exhaustion |
| Executed | Yes | `queueWorkOrder` |
| Effective | Yes | No seed consumption when queued |
| Observable | Yes | `queuedWorkOrderIds` |
| Settled | Yes | Order persisted queued |
| Repeatable | Yes | Deterministic |

## Trace

- Queueing: `queueWorkOrder(order, 'phase_capacity')`
  (`registry-work-orders.ts:2601`, `registry-work-order-activation.ts:1065`) after
  `assertTransition` via `work-orders.ts:764`.
- Seed: `isBoundWorkOrder` is false for queued, so `createPlantingWorkOrder` skips
  `consumeSeedInventoryForPlantOrder` (`registry-work-order-planting.ts:1569-1583`).
- Diagnostics: `queuedWorkOrderIds` (`src/farmbench/runner/phase-advance.ts:98-100`).
- Later promotion: the scheduler binds a freed slot and settles seed then
  (`src/farmbench/engine/scheduler/index.ts:1327-1386`), guarded by `seedSettled`.
- Inconsistent code: one queue path returns `code: 'QUEUED'`
  (`registry-work-orders.ts:2606`), another returns `code: 'OK'` with `queuedReason`
  (`registry-work-order-activation.ts:1073-1078`) — LOW F04-2.
- Source symbol: `queueWorkOrder` (`work-orders.ts:764` caller).
- Evidence class: source-verified.

## Verdict

Functional. A queued order holds its position and its seed.
