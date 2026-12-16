# Stage 2 — Tool invocation

Question: does `invokeTool` return documented result codes for a blocked or locked call?

## What works

- **source-verified** `runner/dispatcher.ts#invokeTool` wraps `invokeToolInternal`, caches by `idempotencyKey`, records the transcript entry and applies phase-round metadata (dispatcher.ts:960-1075).
- **source-verified** the guard chain in `invokeToolCore` returns typed codes: `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`, `EXTERNAL_LABOR_DISABLED`, `VALIDATION_ERROR`, `TOOL_NOT_AVAILABLE`, `BANKRUPT`, `NO_CREW`, `ROUND_BUDGET_EXHAUSTED`, `LIMIT_REACHED` (dispatcher.ts:1090-1330).
- **source-verified** `tools/tool-codes.ts#classifyToolError` converts a thrown handler error into a `ToolResultCode` and a `harness` flag, and the dispatcher records harness faults in `session.harnessErrors` (dispatcher.ts:1558-1570).

## Gaps

- The lock code `LIMIT_REACHED` is overloaded with horizon/limit refusals (`dispatcher.ts:1414,1464`) which do not carry `lockedUntilPhase`; the agent must branch on the payload, not the code.

## Fix

- Use a distinct code (e.g. `CALL_LOCKED`) for the three-strike lock, keeping `LIMIT_REACHED` for horizon limits.
