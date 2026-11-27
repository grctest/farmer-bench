# Stage 3 — Commit phase

## Question

Does `commitSessionPhase` advance the cursor exactly once per successful commit, including on retry?

## Intended contract (docs)

`lat.md/runner-internals.md#Concurrency and commit helpers` says `commitSessionPhase` "owns transcript slicing, commit watermarks, and grid snapshots." `lat.md/runner-internals.md#Phase advancement module` says `advanceSessionPhase` "commits a completed phase." `lat.md/simulation.md#Phase clock` says night commits every simulated phase so "every simulated phase still commits a snapshot and transcript." `lat.md/persistence.md#Run store` commits "bind state, transcript, and grid truth together" — i.e. one commit, one atomic bundle. `lat.md/tools.md#Dispatcher sessions` documents an idempotency key so "a reused id with different arguments cannot replay a stale result."

## What works

- In `phase` snapshot mode, the happy path is exact-once. The `--seed 1` probe drove 8 `end_phase` calls; each successful commit appended exactly one day log, one snapshot, and advanced `posting_watermark` to the state's posting count (1→2→3→7→8→9). Rejected calls (`PHASE_NOT_ALLOWED`, i=3/i=4) changed no cursor and no row count.
- `commitSessionPhase` slices the transcript from `persistedTranscriptLength` and advances it afterward (`src/farmbench/runner/session-commit.ts#commitSessionPhase:70-85`), so a transcript entry is not double-appended within one session. `mergeCommittedCheckpoint:39-52` takes `Math.max` of current and committed ids, keeping the in-memory checkpoint monotonic.
- The full persisted year ended with watermark == state counts == table row counts (`393/3`), with `postingIdsUnique: true` — no duplicate posting ids over 1460 phases.

## What is broken or missing for an AI agent

- **A retried commit is not idempotent at the store seam.** `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1128-1157` issues plain `INSERT`s into `day_log` (`#appendDayLogImpl:1160-1179`), `state_snapshot` (`writeSnapshotImpl:75-93`), and `transcript_entry` (`#appendTranscriptEntriesImpl:967-989`). The schema gives them only `AUTOINCREMENT` primary keys — no `UNIQUE (run_id, day, phase, tick)` constraint (`src/farmbench/persistence/migrations.ts:23-30,64-72,99-109`). `--seed 1` probe: calling `store.commitPhase(runId, 1, 'morning', 1, …)` twice took snapshots **1→2→3** and day logs **0→1→2**; `listDayLogs` returned two rows at tick 1 and `buildRunTimeline` emitted two entries with the identical id `day-log:0:1:morning:1` (`duplicateTimelineIds`).
- The dispatcher's in-memory idempotency map (`src/farmbench/runner/dispatcher.ts#invokeTool` / `idempotencyKey`, stage 1 `tools.md` claim) only dedupes tool calls *within one session*. It is not consulted by `store.commitPhase`, so a resumed/restarted session or a directly retried commit duplicates the durable trail. There is no persisted commit idempotency key.
- `mergeCommittedCheckpoint` blindly advances to the newest returned row id, so after a duplicate retry the session's checkpoint points at the duplicate, which then becomes the rollback anchor (stage 6) — widening the inconsistency instead of healing it.

## Fix

1. Add a persisted commit key, e.g. `UNIQUE (run_id, day, phase, tick, kind)` on `day_log`/`state_snapshot`, and change the inserts to `INSERT ... ON CONFLICT DO NOTHING RETURNING id`; reuse the returned existing id rather than creating a new row.
2. Pass that id back through `CommitPhaseResult` and have `mergeCommittedCheckpoint` compare ids, not take a blind `Math.max` of freshly inserted ones.
3. Add a regression test that two `commitPhase` calls with identical arguments leave row counts and `listDayLogs()` unchanged, and that the timeline has unique ids across a `--seed 1` year.

## Evidence citations

`src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94`, `#mergeCommittedCheckpoint:39-52`; `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:98-161`, `#persistReflectionResolution:164-207`; `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1128-1157`, `#appendDayLogImpl:1160-1179`, `#appendTranscriptEntriesImpl:967-989`; `src/farmbench/persistence/migrations.ts:23-30,64-72,99-109`; `src/farmbench/runner/timeline.ts#buildRunTimeline:46-98`. `--seed 1` probe: `probe-core.out.json` field `retry` and `commit.steps`. `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/persistence.md#Run store`, `lat.md/tools.md#Dispatcher sessions`.
