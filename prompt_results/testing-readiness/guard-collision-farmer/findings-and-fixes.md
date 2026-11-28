# Findings and fixes — guard-collision farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — HIGH — direct and dispatcher paths report different winning codes (`S`,`R`)

`runner/invoke-guards.ts:10-17` publishes two precedence tables. With budget spent + unknown tool + bankrupt + Night phase, the dispatcher returns `ROUND_BUDGET_EXHAUSTED` (`dispatcher.ts:933`) while the direct path returns `UNKNOWN_TOOL`. `canonicalToolCode` is opt-in and the dispatcher leaves legacy codes on the wire (`tool-codes.ts:887-897`; probe: `canonicalToolCode('UNKNOWN_TOOL') = 'NOT_FOUND'`), so both codes reach the agent.
**Fix:** extract one `evaluateInvokeGuards(session, name, args)` returning the winning code from a single ordered list, used by both `invokeDirectTool` and `invokeToolCore`; keep dispatcher-only guards as explicit entries. Add a regression constructing the four-way collision and asserting identical code, `ok:false`, unchanged state hash and classification on both paths. Behavioural change — needs an evidence/golden review.

### F-2 — MEDIUM — "all four guards fire" is not the implemented semantics (`S`)

Both paths return on the first failing guard (`dispatcher.ts:933,962,981,995,1006,1131,1150`; `invoke-guards.ts:10-17`); there is no aggregate rejection payload.
**Fix:** choose one contract and document it: add `rejectedGuards: string[]` to the failure envelope listing every tripped guard (keeping the winning `code`), or amend the testing prompt to require deterministic first-failure semantics.

### F-3 — LOW — `assertStateInvariants` is not a collision participant (`S`)

The hub runs on ticks/validation boundaries (`invariants.ts:106`; `facade.ts:303-309`), while collision rejections return before a handler runs, so the collision itself never reaches the hub.
**Fix:** clarify in `lat.md/runner-internals.md#Guards, limits, and validation` that invariants are a post-tick safety net. Evidence note only.

## Now-fixed (prior findings resolved in current source)

- **No prior finding fully resolved by a recent change.** The divergence is explicitly documented as deferred in `invoke-guards.ts:6-8` and `lat.md/runner-internals.md#Guards, limits, and validation`; it remains an open design decision rather than a regression.

## Regression-safe behaviour confirmed

- Every named guard has a specific registered code; rejections precede handlers `S`.
- `invokeBatch` rolls back state and transcript on failure `S`.
- Limits are explicit: 64 KiB args, 12 calls/round, 256-char ids, 512 KiB result cap `R`.
- `classifyFailure` keeps harness faults distinct; unregistered codes throw `S`.
- Terminated runs keep `reflect`/`get_*`; three-strike locks clear at the next phase `S`.
- `bankruptcyReason` (`scoring.ts:767`) is the single authoritative reason behind `BANKRUPT` `S`.
