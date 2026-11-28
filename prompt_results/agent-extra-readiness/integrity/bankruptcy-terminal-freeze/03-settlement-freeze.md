# Stage 3 — Settlement freeze

In the bankrupt state, do settlement calls stop mutating cash and ledger?

**What works (`source-verified`).** `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (`:27-29`) blocks every non-`reflect`, non-`get_` call after termination; both `invokeTool` (`dispatcher.ts:883` → `invokeToolCore:918`) and `invokeDirectTool` (`scripted.ts:1381` → `invokeToolCore`) apply it. Blocked settlement tools never reach a handler, so cash/ledger are not mutated by tool calls post-termination. `lat.md/runner-internals.md#Failure classification` matches.

**What is broken/missing (`source-verified`).** The read-only allowlist is name-based (`get_` prefix), independent of `isReadOnlyTool` (F5): a future paid `get_*` mutation would slip through the freeze. The freeze status is not agent-visible (F1).

**Fix.** Combine the prefix check with `isReadOnlyTool(name)` (F5); expose `blockedCalls` in observation (F1).
