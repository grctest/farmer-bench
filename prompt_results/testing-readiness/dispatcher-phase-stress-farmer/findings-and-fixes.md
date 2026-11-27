# Findings and fixes — dispatcher / phase-budget stress farmer

Ranked by severity. All findings are **source-verified**; no seeded run or live model was executed. No fix was applied.

## F-1 — MEDIUM — `lockedUntilPhase` not published by `buildObservation`

- Prompt cites `src/farmbench/engine/observe.ts#buildObservation` for `lockedUntilPhase`. Full-tree scan: zero occurrences in `observe.ts`. The field exists only in rejection envelopes at `runner/dispatcher.ts:982` (unknown-tool 3-strike) and `:1195` (handler-failure 3-strike).
- Effect: a stress-calling agent cannot see impending/active tool locks in the observation; it learns them only by triggering the third failure. Guards fire correctly, so this is observability drift.
- Fix: extend `ObservationOptions` (`observe.ts:2194`) with lock/failure-count telemetry and publish a `phaseLocks` view from `buildObservation` (`:2280`); update the doc citation and assert the view in a phase-saturation replay test.

## F-2 — LOW — `openRunStore` attributed to consumer files

- Prompt lists `openRunStore` under `runner/observability.ts`, `runner/timeline.ts`, `cli/commands/replay.ts`. Definition: `src/farmbench/persistence/run-store.ts:264`.
- Fix: correct citations to `persistence/run-store.ts#openRunStore`; add `@lat` references at consumers if navigation from those files is intended.

## F-3 — INFO — no runtime stress probe

- No `bun` binary on PATH and no live-model authorisation; `lat check` failed on broken `@lat.md/core` / `@lat.md/stemmer` module resolution.
- Fix: run a seeded dispatcher stress scenario that fills each phase, triggers the 3-strike lock, submits a failing batch, and sleeps 30 days; assert `lockedUntilPhase` in both the rejection and the observation, that every phase writes a snapshot/transcript, and that the year ends.

## F-4 — INFO — positive finding

- All other cited plumbing symbols (`PHASE_WINDOWS`, `invokeToolCore`, `invokeTool`, `invokeBatch`, `sessionOperatorTelemetry`, `parseSleepRequest`, `MAX_END_DAY_TRANSITIONS`, `validateToolArgs`, `toolStatusForCode`, `invokeDryRun`, `openRunStore` in its real file, `endPhase`, `runTick`) were found in source with the documented behaviour. No silent truncation or uncommitted phase path was found.
