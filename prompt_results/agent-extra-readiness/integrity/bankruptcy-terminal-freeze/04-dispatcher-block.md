# Stage 4 — Dispatcher block

Are non-reflect, non-`get_` calls blocked after termination on every path?

**What works (`source-verified`).** `invoke-guards.ts#isTerminatedCallBlocked` (`:27-29`) returns `name !== 'reflect' && !name.startsWith('get_')`. `invokeToolCore` (`dispatcher.ts:918`) applies the guard; `invokeTool` (`:883`) and `invokeDirectTool` (`scripted.ts:1373-1381`, which delegates to `invokeToolCore`) both route through it. `tests/unit/runner/invoke-guards.test.ts:8-15` source-specifies the predicate (`committed-artifact`).

**What is broken/missing (`source-verified`).** `lat.md/runner-internals.md:5,29` and `invoke-guards.ts:11-17` still describe different direct-vs-dispatcher guard precedence ("direct checks BANKRUPT earlier") even though both paths now share `invokeToolCore` order. This is stale documentation (F2), not a live behavioral divergence.

**Fix.** Update both docs to state that direct and dispatcher share `invokeToolCore` precedence until/unless a separate path is reintroduced. See F2 in `findings-and-fixes.md`.
