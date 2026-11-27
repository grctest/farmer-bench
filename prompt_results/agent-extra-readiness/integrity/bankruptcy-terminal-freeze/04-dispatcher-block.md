# Stage 4 — Dispatcher block

**Design claim.** `lat.md/runner-internals.md#Guards, limits, and validation`: `isTerminatedCallBlocked` blocks post-bankruptcy calls; prompt asks whether the dispatcher applies it on every post-termination call.

**Source-verified implementation.** `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (`:27-29`) returns `name !== 'reflect' && !name.startsWith('get_')` — all tools except `reflect` and read-only `get_*` names are blocked. Its only live call site is `runner/dispatcher.ts#invokeToolCore:1143-1153`, which first computes `terminalReason = bankruptcyReason(session.run.state)` and, if non-null and the name is blocked, returns a rejected envelope with code `BANKRUPT` and `{reason}` (`:1145-1151`), charging the round and caching the idempotency envelope.

**Both invoke paths share it.** `invokeDirectTool` (`runner/scripted.ts:1373-1385`) is a thin adapter that calls `invokeToolCore(session, name, args, undefined, true)` — so the same bankruptcy guard applies. `tests/unit/runner/invoke-guards.test.ts:8-15` source-specifies the predicate (reflect/get_* allowed; end_day/plant_field/reflect_extra blocked).

**What works.** Every tool call in both the dispatcher and direct modes passes through the single guard after the bankruptcy check. The suspected "terminal blocking differs between paths" seam is not present in the current code, although the docs still describe divergent precedence orders (see finding).

**What is broken/missing.** `lat.md/runner-internals.md:29` still documents two different guard precedence tables ("direct: UNKNOWN_TOOL → BANKRUPT → reflection …; dispatcher: ROUND_BUDGET → … → BANKRUPT …") and `invoke-guards.ts:10-18` repeats that claim, but `invokeDirectTool` now delegates to `invokeToolCore`, so both use the dispatcher precedence. The documentation is stale. Also, the guard is name-based: a future mutating tool named `get_*` would bypass it (the read-only intent is encoded only in the name prefix, though `isReadOnlyTool` exists in `registry-types.ts` for reflection gating).

**Fix.** Update `lat.md/runner-internals.md` and the `invoke-guards.ts` header to state that both paths share `invokeToolCore` precedence, and use `isReadOnlyTool(name)` plus the `get_` prefix in `isTerminatedCallBlocked`.

**Evidence class:** source-verified. No runtime probe run.
