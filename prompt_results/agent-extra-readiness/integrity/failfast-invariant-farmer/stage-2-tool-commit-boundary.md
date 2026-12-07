# Stage 2 — Tool commit boundary

Does each mutating tool commit through a path that invokes the hub, and does the
agent observe rejection on invalid input?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Hub invoked after tool handler | Yes | `src/farmbench/runner/dispatcher.ts:1518-1520` |
| Read-only + unchanged state exempt | Yes, and only then | `dispatcher.ts:1518` (`!isReadOnlyTool(tool) || nextState !== session.run.state`) |
| Violation is observable | Yes | rejected envelope `VALIDATION_ERROR` / `INVARIANT_VIOLATION` (`dispatcher.ts:1521-1534`) |
| Violation aborts commit | Yes | returns before `nextRun` is assigned (`dispatcher.ts:1536`) |

## Per-stage trace

- **Tool/schema:** every registered tool result passes through `dispatchToolCall`.
- **Registration/availability:** all mutating tools.
- **Handler:** handler returns `result.state`; the dispatcher, not the handler,
  enforces the invariant gate.
- **Engine mutation:** `nextState` may be a fully mutated FarmState.
- **Scheduler/Night caller:** not required for this boundary.
- **Persisted state/invariants:** `assertStateInvariants(nextState)`.
- **Observation/alert:** the agent receives the rejection envelope with reason
  `INVARIANT_VIOLATION` and the underlying message.
- **Ledger/NAV:** any ledger/cash imbalance is caught here by `assertLedger`
  inside the hub.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts:1518-1535`.
- **Evidence class:** source-verified.

## What works

This is the strongest boundary: a mutating tool cannot commit a state that fails
the hub, and the failure is returned to the agent as a typed rejection rather
than thrown into the runner. The check is not limited to a subset of tools.

## What is broken or missing

Nothing material. The gate depends on `isReadOnlyTool` being correct; a
misclassified mutating tool would still be checked because `nextState !==
session.run.state` for any real mutation.

## How to fix

No fix required.
