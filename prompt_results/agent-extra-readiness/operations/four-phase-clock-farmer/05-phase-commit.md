# Stage 5 — Phase commit

## Question

Does each boundary settle its work exactly once as the clock crosses it, and can the agent observe that?

## Intended contract (docs)

`lat.md/architecture.md#Run lifecycle` says each agent phase ends in `endPhase`, which runs `runTick` and caches via `snapshot`, and `openRunStore` commits phases. `lat.md/runner-internals.md#Phase advancement module` says `advanceSessionPhase` commits a completed phase and `advanceInteractivePhase` handles the evening→night→morning cascade. `lat.md/simulation.md#Phase clock` says night is a non-interactive settlement close. `lat.md/simulation.md#Sleep and multi-day advance` says every simulated phase still commits a snapshot and transcript.

## What works

- Every sim phase commits exactly once per day. The `--seed 1` full-year commit trace (recording `store.commitPhase`) gave `phaseCounts: {morning:365, afternoon:365, evening:365, night:365, reflection:364}` — 4 canonical phases × 365 days = 1460, with no missing canonical phase and no duplicate canonical phase. All commits carried `kind:'phase_resolution'` (`everyCommitKindPhaseResolution: true`).
- The commit path is a real chain: `src/farmbench/runner/dispatcher.ts#invokeToolCore:1421` → `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:210-252` → `#advanceSessionPhase:98-161` (calls `src/farmbench/engine/facade.ts#endPhase:232-289` → `src/farmbench/engine/tick.ts#runTick:72-98`) → `src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94` → `store.commitPhase`. The same chain is used by `end_day`/`advance_one_day` (`dispatcher.ts:1213-1238`).
- The trace confirms night really runs: `night` commits at ticks 3, 7, 11, … (the pre-advance coordinate), one per day, even though the observation never shows it. The nightly settlement work (`finance-system.ts#createFinanceSystem`) therefore executes 365 times in a year.

## What is broken or missing for an AI agent

- **Night is committed but unobservable.** `advanceInteractivePhase:225-234` performs *two* `advanceSessionPhase` calls when the current phase is `evening`: evening→night, then night→morning. Both commits happen inside a single `end_phase` tool call, so the agent's next observation is already morning. Probe short trace: `morning>afternoon>evening>morning>…`, tick increments `1,1,2`; `phase:'night'` never appears in any observation. The `PHASE_NOT_ALLOWED` night gate at `dispatcher.ts:1004-1021` is consequently unreachable from a normal `end_phase` loop — a live guard with no live caller in that path.
- **Commit ticks are pre-advance coordinates, and reflection commits reuse them.** `advanceSessionPhase:147-159` commits `completedClock.ticks` (the tick *before* `runTick`), so canonical commits carry ticks 0…1459, not 1…1460. `persistReflectionResolution:164-207` commits with `session.run.state.clock.ticks` after the night→morning advance, reusing ticks 4, 8, …, 1456 that also belong to the following morning commit. The full-year probe therefore saw `commitCount: 1824`, `duplicatedTickCount: 364` (`4,8,12,16,20,…`), and `missingTickCount: 1` (`1460`). An agent that verifies "1460 ticks" by counting commit rows or distinct tick ids gets the wrong answer.
- **Reflection is a fifth, non-canonical commit per day.** 364 of the 1824 commits are `reflection` records (no reflection on the final day). They are session-level resolution records by design, but they are indistinguishable from phase commits in the `kind` field (`phase_resolution`) and in the tick coordinate.

## Fix

1. Stamp reflection records with a distinct kind (`reflection_resolution`) and a distinct coordinate, e.g. `commitSeq` or `tick: completedClock.ticks` plus `phase:'reflection'`, so per-tick counts cannot double-count; update `session-commit.ts#commitSessionPhase` payload typing accordingly.
2. Publish the cascade in the `end_phase` envelope: add `committedPhases: [{phase, tick, day}]` listing both the evening→night and night→morning commits, so a text-only agent can count 4 boundaries per day without interpreting internal snapshots.
3. Either expose a read-only night snapshot tool, or amend `lat.md/simulation.md#Phase clock` to state explicitly that night is a commit-only phase never occupied by the agent, and that the night mutation gate is a defensive boundary for other entry points (play/provider replay).

## Evidence citations

`--seed 1` probe fields from `probe-full-year.ts`: `runA.commitCount:1824`, `runA.phaseCounts`, `runA.duplicatedTickCount:364`, `runA.duplicatedSample`, `runA.missingSample:[1460]`, `runA.first8`, `runA.last4`, `runA.everyCommitKindPhaseResolution:true`; from `probe-orientation.ts`: `short_trace.phase_sequence`, `short_trace.tick_increments`. Source: `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:98-161`, `#persistReflectionResolution:164-207`, `#advanceInteractivePhase:210-252`; `src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022,1421`; `src/farmbench/engine/tick.ts#runTick:72-98`. Docs: `lat.md/architecture.md#Run lifecycle`, `lat.md/runner-internals.md#Phase advancement module`, `lat.md/simulation.md#Phase clock`.
