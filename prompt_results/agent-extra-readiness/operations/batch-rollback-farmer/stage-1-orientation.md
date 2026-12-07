# Stage 1 - Orientation

Does the agent see the session's mutable state before submitting a batch?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_observation` is registered in the observe domain; `buildObservation` projects work orders, notices, deadlines (`src/farmbench/engine/observe.ts#buildObservation`, payload assembly at 3520). |
| Reachable | Yes | `invokeTool` admits `get_observation` by phase registry (`src/farmbench/runner/dispatcher.ts#invokeTool`, 913). |
| Executed | Yes | Provider loop calls tools through `invokeBatch` (`src/farmbench/providers/session.ts`, 985). |
| Effective | Yes | Every envelope carries `stateHash`, `navCents`, `roundsUsed`, `roundsLeft` (`dispatcher.ts#envelope`, 676-722). |
| Observable | Yes | Work-order status, paused orders and notices are in the observation; `get_grid_status` exposes live/persisted grid truth. |
| Settled/durable | N/A | Read-only. |
| Repeatable | Yes | Same seed/state gives the same observation. |

## Trace

- **Tool/schema:** `get_observation` plus `get_grid_status` (`src/farmbench/tools/registry/grid.ts`, 138-139, domain `observe`).
- **Registration/availability:** `availableToolsForState` filters by phase; observe tools are `'*'`.
- **Handler:** `buildObservation` and `grid.ts#liveGridSummary`.
- **Engine mutation:** none (read-only; `isReadOnlyTool`).
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** reads `session.run.state`; no mutation.
- **Observation/alert:** `deadlines`, `alerts`, `notices`, work-order list.
- **Ledger/NAV:** envelope `navCents` from `navSnapshot`.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence class:** source-verified.

## Result

Orientation is functional. The agent can read the mutable farm state (work orders, notices, grid summary) before batching, and each envelope reports the state hash and NAV it will be rolling back to. The snapshot object itself is runner-internal, which is appropriate; the agent needs the state, not the snapshot record.
