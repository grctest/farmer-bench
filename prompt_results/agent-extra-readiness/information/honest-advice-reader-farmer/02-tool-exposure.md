# Stage 2 — Tool exposure

Question: is `get_advice` registered, routed by the dispatcher and callable from a fixed-seed `--seed 1` run?

## What works

- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` registers one entry, `get_advice`, at order 54, domain `observe`, phase `*`, with an explicit closed `inputSchema` (source-verified).
- It is assembled into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and dispatched by the generic `src/farmbench/runner/dispatcher.ts#invokeTool` path; the handler receives `ToolContext.seed` from `session.run.seed` (`dispatcher.ts` line ~1543).
- `readOnly: false` is deliberate: a paid read charges cash and owner hours, so it is excluded from the reflection window (`src/farmbench/runner/reflection.ts` via `isReadOnlyTool`).
- A zero-cost read is not refused for negative cash: the guard is `visitCostCents > 0 && cash < visitCostCents` (source-verified, `info-advice.ts` line ~488), matching `information-programs.md#Advice and rumours`.

## What is broken or missing

- The seed passed into the handler is the raw run seed and it is echoed back in `adviceReadId` (F1). Tool exposure itself is complete.

## Evidence

- Source-verified: registry entry and dispatcher context wiring. No live provider is required; the handler is pure state → state.
