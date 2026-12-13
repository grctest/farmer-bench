# Stages 3-4 - Settlement freeze and dispatcher block

Lens: in a bankrupt state, do settlement calls stop mutating cash/ledger, and are
non-reflect/non-`get_` calls blocked?

## Stage 3 - Settlement freeze

**What the code does.**

- `src/farmbench/engine/facade.ts#endPhase` returns the run unchanged when
  `isBankrupt(run.state)` (`facade.ts:340-342`), so no tick systems run and no Night
  settlement posts.
- `advanceSleepDays` checks `isBankrupt` before each phase step and returns a `bankrupt`
  wake reason (`runner/phase-advance.ts:299-326`).
- Scoring uses the forced basis for a bankrupt terminal state (`scoring.ts:1326-1351`).

**Verdict.** Works for engine-driven settlement: the clock and systems are frozen.

## Stage 4 - Dispatcher block

**What the code does.** `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`
is `name !== 'reflect' && !name.startsWith('get_')` (`invoke-guards.ts:18-20`). The dispatcher
applies it at `dispatcher.ts:1206-1216`, returning a `BANKRUPT` rejection.

**The gap (BF-01).** The predicate is name-based, but the canonical read-only predicate is
`isReadOnlyTool`, which lets an explicit `readOnly: false` win over the `get_` prefix
(`tools/registry-types.ts:128-131`). `get_advice` declares `readOnly: false`
(`tools/registry/info-advice.ts:238-243`) because it can post a professional-fee ledger entry
and charge cash and owner hours (`info-advice.ts:626-645`, `681-691`). In a bankrupt session
during morning/afternoon/evening it passes the `BANKRUPT` guard, passes
`availableToolsForSession` (which does not consult bankruptcy, `dispatcher.ts:523-540`) and
mutates cash, ledger and extended systems. The Night non-interactive gate rejects it first
(`dispatcher.ts:1163-1183`), so reachability is "bankrupt in M/A/E" - e.g. a batch call or a
direct/scripted invocation.

**Guard precedence (BF-04).** `lat.md/runner-internals.md:29` documents
`... BANKRUPT -> PHASE_NOT_ALLOWED ...`, but phase gates at `dispatcher.ts:1099-1113` and
`1163-1183` run before the terminal check at `1206-1216`, so a bankrupt phase-mismatched call
reports `PHASE_NOT_ALLOWED`, not `BANKRUPT`.

**Verdict.** The block exists but is not identical to the declared read-only semantics.
