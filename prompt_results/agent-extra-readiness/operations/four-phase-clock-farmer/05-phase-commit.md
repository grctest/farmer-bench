# Stage 5 — Phase commit

**Agent question:** does each boundary settle its work exactly once as the clock crosses it?

## Documented contract (committed-artifact)

- `lat.md/simulation.md#Tick ordering`: `runTick` advances the clock first, runs systems, checks
  invariants; cheap summary invariants every tick, full hub on Night close / `validateAlways`.
- `lat.md/architecture.md#Run lifecycle`: each agent phase ends in `endPhase`, which runs `runTick`
  and caches via `snapshot`; the run store commits phases.
- `lat.md/runner-internals.md#Phase advancement module`: `advanceSessionPhase` commits a completed
  phase; `advanceInteractivePhase` handles the evening→night→morning cascade; `commitSessionPhase`
  owns transcript slicing and commit watermarks.
- `lat.md/simulation.md#Farm state and invariants`: the invariant gate reconstructs the canonical
  phase/day from `clock.ticks` and rejects contradictory triples.

## Source evidence (source-verified)

- `src/farmbench/engine/facade.ts#endPhase` (lines 297–347): asserts invariants when `validate`,
  returns the run untouched if bankrupt, else calls `runTick(...)` once and
  `detachCatalogReferences` on the advanced state.
- `src/farmbench/engine/tick.ts#runTick` (lines 98–119): exactly one `advancePhase` per call, then
  systems in order, then `assertSummaryInvariants` always and `assertStateInvariants` per options.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (lines 109–176): calls `endPhase` once,
  then `commitSessionPhase(...)` once with the **completed** clock's `day/phase/ticks` and the
  advanced state. It returns early without committing when `advanced === run` (bankrupt) or there is
  no persistence.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` (lines 77–110): calls
  `store.commitPhase(runId, day, phase, tick, payload, state, transcriptSlice, snapshotSessionGrid)`
  once, merges checkpoint watermarks by `Math.max`, and trims transcript exactly.
- `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (lines 1275–1307): one DB transaction
  appends one day-log row via `appendDayLogImpl`, optionally writes a snapshot (nightly mode, tick 0,
  night, or `tick === TICKS_PER_CROP_YEAR`), and appends the transcript slice.
- `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` (lines 229–271): for `evening`,
  advances evening→night then night→morning with one `advanceSessionPhase` per tick; other phases
  advance once. `#closePhaseAtRoundLimit` in the dispatcher routes budget-triggered closes through
  the same function.
- `src/farmbench/season/attempt.ts` (lines 496–524) opens a managed run store and passes it into
  `createSession`, so benchmark runs always have persistence; direct/no-store sessions deliberately
  skip the commit.

## What works

- One phase close = one `endPhase` = one `advancePhase` tick = one `commitPhase` day-log row. The
  evening cascade covers two ticks with two commits; a full day is four commits. The invariant gate
  runs on the night close (and on summary every tick), catching a contradictory clock triple at the
  boundary that introduced it.
- No double-commit path was found: `end_phase`'s tool handler
  (`tools/registry/clock.ts#clockToolEntries`) returns the *same* state with an advisory payload; the
  dispatcher alone performs the advance, exactly once, in either the single-step or sleep branch
  (`dispatcher.ts` lines 1651–1691). Bankruptcy freezes the clock and stops commits.

## What is broken or missing for an AI agent

- No phase-commit defect found. The only gap adjacent to this stage is **F5** (no artifact counts
  the committed phase records to prove 1460 of them), which is recorded in stage 8.

## Verdict

**WORKING.** Each boundary settles exactly once; no skipped or double-counted commit in source.
No runtime probe was run.
