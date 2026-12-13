# Bankruptcy terminal freeze - agentic readiness audit (re-run)

Fresh audit of the current source for one narrow lens: **bankruptcy freezes settlement and
blocks post-termination calls identically in snapshots, dispatcher and scoring**. Prompt:
`prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md`. Output:
`prompt_results/agent-extra-readiness/integrity/bankruptcy-terminal-freeze/`.
Source-only audit: no dispatcher probe or season was run (runtime not re-probed).

## Verdict

**Partial pass.** The bankruptcy decision has one authority (`bankruptcyReason`) shared by
scoring, snapshots, observation and the dispatcher, the engine freezes the clock and tick
settlement once bankrupt, and a caller-supplied `completed` outcome is overridden. But the
terminated-call guard is bypassable by the paid `get_advice` tool, the agent cannot see the
bankruptcy reason after termination, and envelope/snapshot NAV is not the NAV scoring uses.
See `findings-and-fixes.md` (0 Critical, 1 High, 2 Medium, 2 Low).

## Technical result

- Shared authority: `src/farmbench/engine/scoring.ts#bankruptcyReason` (`scoring.ts:1817-1838`)
  is called by `isBankrupt` (`:1072-1074`), `scoreFarmRun` (`:1328`), the observation NAV basis
  (`engine/observe.ts` imports `isBankrupt`), the dispatcher guard (`runner/dispatcher.ts:1207`),
  the scripted runner (`dispatcher-scripted.ts:89`) and `get_insolvency_status`
  (`tools/registry/finance.ts:1665`).
- Freeze: `endPhase` returns the unchanged run when bankrupt
  (`engine/facade.ts:340-342`); the sleep path checks bankruptcy before each step
  (`runner/phase-advance.ts:318-326`).
- Outcome override: `scoreFarmRun` forces `bankrupt` when the terminal state is bankrupt,
  ignoring a caller-supplied outcome (`scoring.ts:1326-1329`), tested at
  `tests/unit/scoring/nav-basis.test.ts:44-56`.
- Dispatcher block: `runner/invoke-guards.ts#isTerminatedCallBlocked` (`:18-20`) called at
  `dispatcher.ts:1208`.

## Economic result

The score of a bankrupt run uses the forced-liquidation basis (correct), but the NAV the agent
sees on envelopes/snapshots omits the NPC capacity adjustment scoring applies - up to 0.2% at
full elevator booking (`scoring.ts:1279-1299`). No season was re-run.

## Evidence and method

- Evidence classes: source-verified (file:line), committed-artifact (tests).
- No dispatcher probe was authorized. Fixed setup if run later: seed 1, drive to bankruptcy,
  then attempt `get_advice`, `get_insolvency_status` and a settlement tool; compare
  `snapshot(run).navCents` with `scoreFarmRun(opening, terminal).terminal.total`.
- Design docs read: `lat.md/scoring.md`, `lat.md/runner-internals.md`, `lat.md/finance.md`,
  plus root `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Trigger | [stage-01-02-orientation-and-trigger.md](stage-01-02-orientation-and-trigger.md) |
| 3 Settlement freeze, 4 Dispatcher block | [stage-03-04-settlement-freeze-and-dispatch.md](stage-03-04-settlement-freeze-and-dispatch.md) |
| 5 Snapshot freeze, 6 Caller override | [stage-05-06-snapshot-freeze-and-override.md](stage-05-06-snapshot-freeze-and-override.md) |
| 7 Consistency, 8 Evidence | [stage-07-08-consistency-and-evidence.md](stage-07-08-consistency-and-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
