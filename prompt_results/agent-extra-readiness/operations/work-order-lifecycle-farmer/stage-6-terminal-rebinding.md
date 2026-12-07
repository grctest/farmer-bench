# Stage 6: Terminal rebinding

Can a done/cancelled order be rebound to a new field or operation?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Resume/activate/delegate tools |
| Reachable | Yes | Terminal order ids accepted as args |
| Executed | Yes | `assertTransition` |
| Effective | Yes | Terminal states have no outgoing edges |
| Observable | Yes | Rejection envelope |
| Settled | Yes | No state change |
| Repeatable | Yes | Deterministic |

## Trace

- Terminal edges: `complete: []`, `cancelled: []`, `failed: []`
  (`src/farmbench/engine/scheduler/work-orders.ts:564-566`).
- Every status write consults the table (`work-orders.ts:713,737,764,793,838,853,1442`), so a
  terminal order cannot be reserved/activated/queued/re-activated.
- Completion is idempotent: `completeWorkOrder` returns the same order if already `complete`
  (`work-orders.ts:1441`), and otherwise transitions and releases `machineId`/`operatorId`.
- Bound-resource views exclude terminal orders (`boundOperatorIds`,
  `work-orders.ts:1703-1714`).
- Source symbol: `ALLOWED` (`work-orders.ts:548`), `completeWorkOrder` (`work-orders.ts:1437`).
- Evidence class: source-verified.

## Verdict

Functional for status rebinding. A direct in-place rewrite of `fieldId`/`operation` on a
terminal order outside these helpers was not found in `scheduler/work-orders.ts`; this audit
did not exhaustively prove absence across every tool module.
