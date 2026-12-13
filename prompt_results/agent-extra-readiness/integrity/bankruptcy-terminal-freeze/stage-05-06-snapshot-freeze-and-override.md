# Stages 5-6 - Snapshot freeze and caller override

Lens: does a persisted terminal snapshot carry the same frozen outcome as the live run, and is a
caller-supplied `completed` outcome overridden by bankruptcy?

## Stage 5 - Snapshot freeze

**What the code does.**

- `src/farmbench/engine/facade.ts#snapshot` returns clock, `stateHash`, NAV and basis
  (`facade.ts:435-443`); `navSnapshot`/`computeNavSnapshot` select forced NAV when bankrupt
  (`:399-432`).
- Tool envelopes use the same `navSnapshot` through `snapshotCached`
  (`runner/dispatcher.ts:654-680`).
- Snapshot rows are canonical state plus hash, re-verified on read
  (`persistence/snapshot-storage.ts:321-350`).

**Consistency gap (BF-02).** `computeNavSnapshot` returns `computeNav(state).total` or
`forcedLiquidationNav(state)`; `scoreFarmRun` additionally applies
`npcCapacityNavAdjustmentCents` (up to 20 bps at full elevator booking,
`scoring.ts:1279-1299`, `1346-1372`). The shipped competitor catalog books 5,000 of 5,000 units
at opening (`catalog/data/competitors/competitors.json`, clamped in
`engine/competitor-arena.ts:110-150`), so for positive NAV the snapshot/envelope number differs
from the scored number by 0.2%. The adjustment is not documented in `lat.md/scoring.md` and has
no test reference. It does not change the bankruptcy decision (same reason function), but it
means "snapshot NAV" and "scoring NAV" are not identical, which this lens explicitly checks.

## Stage 6 - Caller override

**What the code does.** `scoreFarmRun(opening, terminal, outcome)` computes
`bankrupt = bankruptcyReason(terminal) !== null` and `resolvedOutcome = bankrupt ? 'bankrupt' :
(outcome ?? 'completed')` (`scoring.ts:1320-1329`). The terminal basis is chosen from
`resolvedOutcome` (`:1350-1355`).

**Live caller chain.** `src/farmbench/season/attempt.ts:550` (season scoring with
`farmOutcome`), `src/farmbench/runner/personas.ts:794` (outcome derived from
`bankruptcyReason`), `src/farmbench/season/attempt.ts:214` (agent failure).

**Test evidence.** `tests/unit/scoring/nav-basis.test.ts:44-56`: an explicit `completed` outcome
on a bankrupt terminal state still yields `outcome: 'bankrupt'` and the forced terminal total.

**Verdict.** Works: the caller cannot override bankruptcy.
