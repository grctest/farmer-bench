# Stage 7 - Long-season check

**Question:** does a fixed-seed season keep state decoupled from catalog edits throughout?

## What works

The in-process argument for a 365-day season (365 days x 4 phases = 1,460 ticks; `src/farmbench/core/calendar.ts` lines 6-14):

- The catalog is deep-frozen at load (`loader.ts` line 329) and the run holds it as `FarmRun.catalog` (`facade.ts` lines 117-124); nothing reassigns it.
- Every phase goes through `facade.ts#endPhase` (`phase-advance.ts#advanceSessionPhase` line 116, including multi-day sleep at `advanceSleepDays` lines 287-357). `endPhase` asserts before the tick (line 303), detaches catalog leaves after the tick (line 339), and asserts again (line 345).
- Every tool commit whose state object changes is asserted at `dispatcher.ts` line 1625, and tools receive `session.run.catalog` (line 1538), never a freshly loaded bundle.
- No code in the tick loop calls `loadCatalogBundle`: the grep hits are `facade.ts#createRun`/`#restoreRun`, the loader itself, CLI commands, season orchestration and validity scripts. A catalog reload elsewhere in the process cannot swap the open run's bundle.
- The system-set cache is keyed by catalog hash plus assembly digest (`facade.ts` lines 315-325), so an edited bundle cannot reuse systems assembled for another catalog.

Conclusion: within one process, a 365-day fixed-seed season stays decoupled. A catalog edit cannot mutate an open run's state or systems.

## What is broken or missing for an AI agent

- **Cross-process resume loses detachment proof (F2).** The long season is exactly the case where a crash and resume matters; a run that stored detached EPD leaves cannot be resumed in a fresh process.
- **The scored CLI driver re-derives the pin after the season (F1).** `persistScoredRun` creates a second opening from whatever catalog is on disk when the season ends, so an edit during a multi-year scripted run breaks the stored season record.
- **No catalog is archived with the run (F4).** After an edit, the stored season cannot be replayed or verified from its own artifacts.

## How to fix

- Persist the run's real opening state and catalog hash (F1).
- Persist detachment evidence or detach before asserting on resume (F2).
- Archive the catalog bundle with the run (F4).

## Evidence

- Source-verified: `core/calendar.ts` lines 6-14; `facade.ts` lines 117-124, 297-347; `dispatcher.ts` lines 1538, 1618-1625; `phase-advance.ts` lines 109-120, 229-357; `loader.ts` line 329.
- Docs-verified: `lat.md/architecture.md#Run lifecycle`; `lat.md/state-seams.md#Catalog references`.
