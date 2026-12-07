# Stage 3 - Rasterization

Does the scheduler rasterize field operations into encoded coverage runs?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `doneRuns` in the coverage view. |
| Reachable | Yes | On each scheduler advance. |
| Executed | Yes | `advanceWorkOrder` -> `rasterizeOrderCoverage` (`work-orders.ts`, 1234-1242). |
| Effective | Yes | Mask -> `encodeMaskRuns` (1256). |
| Observable | Yes | `doneRuns` and `progressPct`. |
| Settled/durable | Yes | Stored on `WorkOrderCoverage`. |
| Repeatable | Yes | Recomputes from total progress each advance (989-1023). |

## Trace

- **Tool/schema:** scheduler tick.
- **Handler:** `advanceWorkOrder` (`work-orders.ts`, 1125).
- **Engine mutation:** `zoneProgress`, `doneAcres`, `doneRuns`, `progressPct`, `remainingDistanceKm` (1273-1291).
- **Scheduler/Night caller:** `runScheduler` (`engine/scheduler/index.ts`).
- **Persisted state/invariants:** `assertCoverageInvariants(next)` (1292).
- **Observation/alert:** completion and fallback effects.
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage`, `#advanceWorkOrder`.
- **Evidence class:** source-verified.

## Result

Functional. The mask is a deterministic function of total progress (`rasterizeOrderCoverage`, 989-1023), so committed cells are never double-counted.
