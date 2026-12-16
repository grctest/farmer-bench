# Stage 2 — Tool commit boundary

Question: does each mutating tool commit through a path that invokes the hub, and does the agent observe rejection on invalid input?

## What works

- `src/farmbench/runner/dispatcher.ts#invokeToolCore` validates the handler's `nextState` with `assertStateInvariants(nextState)` and `assertNoCatalogReferences(nextState, catalog)` whenever the tool is not read-only or the state changed; on failure it returns a `VALIDATION_ERROR` envelope with reason `INVARIANT_VIOLATION` and does not commit (source-verified, lines ~1608–1640).
- `invokeDirectTool` delegates to `invokeToolCore`, so scripted runs share the same gate.
- The rejection is agent-observable (tool envelope), not a logged notice.

## What is broken or missing

- Nothing at this boundary.

## Evidence

- Source-verified: `dispatcher.ts` lines 1043–1065, 1608–1640.
