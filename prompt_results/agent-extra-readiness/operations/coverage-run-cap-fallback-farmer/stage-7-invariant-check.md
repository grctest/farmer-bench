# Stage 7 - Invariant check

Does `assertCoverageInvariants` hold after each zone commit?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Internal | Exported engine helper. |
| Reachable | Yes | Called from `advanceWorkOrder` and state invariants. |
| Executed | Yes | `work-orders.ts` 1165, 1292; `engine/state/invariants.ts` 168. |
| Effective | Mostly | Checks ranges, progress consistency, ordering/overlap. |
| Observable | Yes | Throws `RangeError`/`TypeError`, caught by dispatcher as `VALIDATION_ERROR` (1531). |
| Settled/durable | Yes | Enforced on every tool result with coverage. |
| Repeatable | Yes | Pure. |

## Trace

- **Definition:** `work-orders.ts#assertCoverageInvariants` (1379-1429+): `doneAcres` in `[0, acres]`, `progressPct` consistency, run rectangle validity, sort/overlap.
- **Cell bound:** only `run.c1 > WORK_ORDER_MASK_CELL_CAP` is rejected (1410); `r0`, `r1`, `c0` have no cap.
- **Zone commit:** `commitZone` (`work-orders.ts`, 1345-1357) is idempotent; after zone effects the state invariants re-check every order with coverage (`invariants.ts`, 165-174). The order's own `doneRuns` are not rewritten by `commitZone`, so the invariant holds.
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants`.
- **Evidence class:** source-verified.

## Result

Partial. Invariants are checked after each advance and on tool results, and they hold for normal paths. The bound is asymmetric: a run with a huge row coordinate but a small `c1` passes, while `lat.md/spatial-internals.md#Coverage masks` describes the cell cap as the bound on stored run coordinates. Finding F12-3.
