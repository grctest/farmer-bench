# Stage 4 — Dispatcher block

Question: trace `isTerminatedCallBlocked`; are non-reflect, non-`get_` calls blocked after termination?

## What works

- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` lets `reflect` through, blocks any tool with an explicit `readOnly: false`, and otherwise allows only `readOnly === true` or a `get_`-prefixed name (source-verified, lines 17–30). An explicit `readOnly: false` wins over a `get_` name, which is what stops the paid `get_advice` mutation in a terminated run.
- `invokeToolCore` calls it with the terminal reason (`dispatcher.ts` line 1286) and returns a `BANKRUPT` rejection envelope with an enabling tool; the same predicate filters `availableTools` (line 1724), so discovery and dispatch agree.

## What is broken or missing

- Nothing; the guard is shared by both entry points because `invokeDirectTool` delegates to `invokeToolCore`.

## Evidence

- Source-verified: `invoke-guards.ts`; `dispatcher.ts` lines 1286, 1719–1725.
