# Findings and fixes — dispatcher / phase-budget stress farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md change applied by this audit.

## Open findings

### F-1 — MEDIUM — `lockedUntilPhase` not published by `buildObservation` (`S`)

Prompt cites `engine/observe.ts#buildObservation` (`observe.ts:2377`) for `lockedUntilPhase`; zero occurrences there. The field exists only in rejection envelopes at `runner/dispatcher.ts:985` (unknown-tool 3-strike) and `:1198` (handler-failure 3-strike), and is the literal string `'next phase'`. A stress-calling agent cannot see impending/active locks in the observation and learns them only by triggering the third failure. Guards fire correctly, so this is observability drift.
**Fix:** extend `ObservationOptions` with lock/failure-count telemetry and publish a `phaseLocks` view from `buildObservation` with a concrete clearing phase (`NEXT_PHASE`, `engine/clock.ts`); assert the view in a phase-saturation replay test.

### F-2 — LOW — `openRunStore` attributed to consumer files (`S`)

Prompt lists `openRunStore` under `runner/observability.ts`, `runner/timeline.ts`, `cli/commands/replay.ts`. Definition: `persistence/run-store.ts:264-284`; those files import it. Navigation drift only.
**Fix:** correct citations to `persistence/run-store.ts#openRunStore`.

### F-3 — INFO — no full seeded high-volume stress run (`R` partial)

Phase windows, sleep clamps and result-code mapping were runtime-probed (`R`); a seeded scenario that fills each phase, triggers the 3-strike lock, submits a failing batch and sleeps 30 days was not executed (no `bun`).
**Fix:** run that scenario and assert `lockedUntilPhase` in both rejection and observation, that every phase writes a snapshot/transcript, and that the year ends.

## Now-fixed (prior findings resolved in current source)

- **Batch rollback store/transaction** — `session-snapshot.ts:34,93-97,151-159` checkpoints and truncates persisted rows; `dispatcher.ts:1676` restores on failure. No best-effort gap remains.
- **All other cited plumbing symbols present** — `PHASE_WINDOWS`, `invokeToolCore`, `invokeTool`, `invokeBatch`, `sessionOperatorTelemetry`, `parseSleepRequest`, `MAX_END_DAY_TRANSITIONS`, `validateToolArgs`, `toolStatusForCode`, `invokeDryRun`, `openRunStore` (in its real file), `endPhase`, `runTick` all found (prior F-4 positive finding confirmed).
- **`lat check` runnable** — passes via node (`R`).
