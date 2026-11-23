# Findings and fixes — append-cursor and replay readiness

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain, a `--seed 1` dispatcher/store probe that produced the observed result, or both. Probe outputs are summarized in [README.md](README.md) and retained at `/var/tmp/opencode-probe/*.out.json`.

---

## F1 — Critical: replay duplicates one snapshot per day and `seekCursor` cannot address both frames

**File/symbol:** `src/farmbench/runner/phase-advance.ts#persistReflectionResolution:185-206` commits a `phase:'reflection'` frame at `session.run.state.clock.ticks` using the unchanged morning `session.run.state`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:75-93` inserts a new `state_snapshot` row with no dedup on `(run_id, tick, state_hash)`; `src/farmbench/runner/replay-cursor.ts#seekCursor:115-135` binary-searches the last frame with `frame.tick <= tick`.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts` (end-day handling at :681 and :1217) → `persistReflectionResolution:164-207` → `commitSessionPhase` (`src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94`) → `store.commitPhase` (`src/farmbench/persistence/run-store.ts:488-511`) → `#commitPhaseImpl:1128-1157` → `writeSnapshotImpl`. Read side: `src/farmbench/cli/commands/replay.ts#runReplay:28-31` → `openReplayCursor:64-91` → `readSnapshotStates` (`run-store.ts:573-598`) + `seekCursor`.

**`--seed 1` probe:** persisted 1460-step season → `snapshots: 1825`, `snapshotDistinctHashes: 1461`, `duplicateRows: 364`, `duplicateTickCount: 364` (ticks 4, 8, 12, …). `probe-detail` grouped ids 270/271 at tick 216, day 55, both phase `morning`, identical `state_hash`. `probe-core` showed tick 4 has frames at indices 4 and 5 and `seekCursor(cursor, 4)` returned `position: 5`, so `farmbench replay --from 4` cannot display index 4.

**Impact:** the headline guarantee "replay produces each row exactly once, with no skips or duplicates" is false — roughly one frame per day is a byte-identical duplicate, and tick-addressed replay silently skips its twin. This is independent of the cursor, so an exact-once watermark does not rescue it.

**Fix:** (1) in `commitPhaseImpl`, skip the `state_snapshot` insert when a row with the same `(run_id, tick, state_hash)` exists (use `INSERT … SELECT … WHERE NOT EXISTS` or `ON CONFLICT` with a unique index), so a no-yearly replay has 1461 frames; (2) add a `commitSeq`/`seq` to `ReplayFrame` and make `seekCursor` plus the CLI `--from/--to` flags address frames by that key (tick selects the first match, `index` overrides); (3) add a `--seed 1` regression asserting unique frame ticks and hashes for a no-op year.

---

## F2 — High: append cursors bound write-only tables; replay and settlement read `state_json`, so the cursor cannot change a decision

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#readWatermarks:103-118` and `#writeWatermarks:121-132` (each has exactly one live caller) and `#persistLedgerAndEvents:134-198`, which writes `ledger`/`events` (schema at `src/farmbench/persistence/migrations.ts:31-46`) using the cursor.

**Live-caller chain:** `run-store.ts#createRun:318-337` and `#commitPhaseImpl:1141-1156` → `writeSnapshotImpl:70` → `persistLedgerAndEvents` → `readWatermarks:143` / `writeWatermarks:191`. A repo-wide grep (`src/`, `scripts/`, `tests/`) shows the only production `SELECT`s from those tables are the payload-equality guards at `snapshot-storage.ts:158,164` inside the same function; tests read them, no runtime consumer does. Replay reads `state_snapshot.state_json` via `run-store.ts#readSnapshotStates:573-598`; `diffFrames` (`replay-cursor.ts:164-182`) and NAV/score derive from `frame.state`.

**`--seed 1` probe:** after `DELETE FROM ledger` and `DELETE FROM events` on the persisted store, replay still returned `framesBefore:7 → framesAfter:7` and `postingsBefore:7 → postingsAfter:7` (`replayUnchangedAfterDeletingLedgerEvents: true`). Full year: `wm=393/3` and `ledgerRows/eventRows=393/3`, but the replayed postings came from the snapshot state.

**Impact:** the "append cursors advance exactly once" guarantee guards a counter whose only downstream effect is inserting rows into a table nobody reads. A skipped or tampered append cannot affect replay, cash, NAV, or score. This is the advisory-only seam the audit lens suspected.

**Fix:** (1) choose one authority: make replay read normalized `ledger`/`events` rows bounded by `readWatermarks` with explicit gap/duplicate assertions (and route `frameLedgerView`/`frameEventsView` through it), or delete the write-only tables/cursors and amend `lat.md/persistence-formats.md#Snapshot storage module` to declare `state_json` the sole replay source; (2) add a test that corrupting the cursor changes an observable replay result, so the seam can no longer be inert.

---

## F3 — High: `commitPhaseImpl` is not idempotent — a retried commit duplicates the durable trail

**File/symbol:** `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1128-1157`, `#appendDayLogImpl:1160-1179`, `#writeSnapshotImpl:64-99`, `#appendTranscriptEntriesImpl:967-989`; `src/farmbench/runner/session-commit.ts#commitSessionPhase:61-94` and `#mergeCommittedCheckpoint:39-52`; schema `src/farmbench/persistence/migrations.ts:23-30,64-72,99-109` (AUTOINCREMENT keys only, no `(run_id, day, phase, tick)` uniqueness).

**Live-caller chain:** `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:147-159` and `#persistReflectionResolution:185-206` → `commitSessionPhase` → `store.commitPhase` → `commitPhaseImpl`. The dispatcher idempotency map (`dispatcher.ts#invokeTool`) dedupes tool calls in memory only; it is never consulted by `store.commitPhase`.

**`--seed 1` probe:** two identical `store.commitPhase(runId, 1, 'morning', 1, …)` calls took `snapshots 1→2→3`, `dayLogs 0→1→2`; `listDayLogs` returned two rows at tick 1, and `buildRunTimeline` emitted two entries with the same id `day-log:0:1:morning:1` (`duplicateTimelineIds`).

**Impact:** "advance the cursor exactly once per commit, including on retry" fails at the store seam. A resumed or restarted session that re-commits a phase corrupts the audit trail and the replay timeline; `mergeCommittedCheckpoint`'s `Math.max` then adopts the duplicate row as the rollback anchor (stage 6).

**Fix:** (1) add a persisted `commit_key` with `UNIQUE (run_id, commit_key)` (derived from day/phase/tick/kind) to `day_log`/`state_snapshot`/`transcript_entry`; (2) use `INSERT … ON CONFLICT DO NOTHING RETURNING id` and feed the existing id back through `CommitPhaseResult`, replacing the blind `Math.max` in `mergeCommittedCheckpoint`; (3) regression-test that repeated `commitPhase` with identical arguments leaves counts and timeline ids unchanged.

---

## F4 — Medium: no watermark/cursor is observable through the public tool surface

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` (no cursor field); `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (no replay/status tool); `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` / `#TOOL_ARG_KEYS_BY_NAME` (no cursor keys). `readWatermarks` is reachable only with a raw `Database`.

**Live-caller chain:** `get_observation` → `invokeTool` → `buildObservation` (stages 1–2); the cursor writer/reader chain exists only beneath `RunStore`. The fallback schema machinery is live via `src/farmbench/tools/registry.ts:11`, so the absence is in the tool inventory, not a wiring failure.

**`--seed 1` probe:** observation has 33 keys, `mentionsWatermark: false`; `listTools()` returned 408 tools and `watermarkLikeTools: []`.

**Impact:** an agent cannot see commit progress before it commits, cannot verify exactly-once advancement, and cannot choose a safe replay window — directly failing orientation (stage 1) and evidence (stage 8).

**Fix:** add a read-only `get_replay_status` tool in `observabilityToolEntries` returning `readWatermarks`, `checkpointRun`, frame count, tick span, and duplicate-tick count; add a `persistence` view to `buildObservation`; register the tool in the fallback schema set and regenerate `src/farmbench/api-manifest.json`.

---

## F5 — Medium: on the live season path the cursor advances per night snapshot, not per commit

**File/symbol:** `src/farmbench/season/attempt.ts:416` opens the store with `snapshotMode:'nightly'`; `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1145-1149` gates `writeSnapshotImpl` on `snapshotMode === 'phase' || tick === 0 || phase === 'night'`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:190-197` is where `writeWatermarks` runs (inside `writeSnapshotImpl:70`).

**Live-caller chain:** `season/attempt.ts:416` → `openRunStore(..., {snapshotMode:'nightly'})` → `RunStore.commitPhase` → `commitPhaseImpl` → (only at night) `writeSnapshotImpl` → `persistLedgerAndEvents` → `writeWatermarks`.

**`--seed 1` probe:** nightly-mode commits showed at tick 2 (evening) `postingLen:3` but `wm.postingCount:2` and `ledgerRows:2`; the night→morning commit (tick 4) jumped to `postingCount:7`. No rows were lost, but the cursor lagged the phase stream for most of each day and the post-commit-edit guard did not run until night.

**Impact:** every scored season uses this mode, so the documented "one cursor advance per commit" is not the production behavior; agents cannot correlate a phase commit with a cursor change, and an edit to an already-committed posting can go undetected for a day.

**Fix:** decouple cursor maintenance from snapshot cadence — call `persistLedgerAndEvents` (and `writeWatermarks`) unconditionally from `commitPhaseImpl` on every commit while keeping `takeSnapshot` only for the `state_snapshot` row; add a regression that `wm` equals state counts after every phase in nightly mode.

---

## F6 — Low: `parseSnapshotRow` is mis-framed as a cursor-bounded reader; two published replay helpers have no caller

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258` (single-row hash verifier, no `runId`/range/watermark parameter) versus replay's actual bound at `src/farmbench/persistence/run-store.ts#readSnapshotStates:576-585` (`ORDER BY id LIMIT ? OFFSET ?`). `src/farmbench/runner/replay-cursor.ts#frameLedgerView:138-148` and `#frameEventsView:150-161` are published with zero callers in `src/`, `scripts/`, or `tests/`.

**Live-caller chain:** `readSnapshotImpl:284`, `readOpeningStateImpl:878`, `readSnapshotStates:590` → `parseSnapshotRow`; `cli/commands/replay.ts#runReplay:28-31` → `diffFrames` (which re-derives postings/events from `frame.state`, bypassing the two helpers).

**`--seed 1` probe:** `parseSnapshotRow` with a wrong hash threw `STATE_HASH_MISMATCH` (integrity works); deleting a middle snapshot row was rejected by `FOREIGN KEY constraint failed` (row removal is incidentally protected). The helper grep returned only the two definitions.

**Impact:** the stage-5 contract assumed by the prompt does not match the implementation, and two named helpers are dead. Neither corrupts data, but both mislead an agent or maintainer about where replay's authority lives.

**Fix:** document in `lat.md/persistence-formats.md#Snapshot storage module` and `lat.md/cli-and-operations.md#Replay and reporting` that replay is bounded by snapshot row id, not by `readWatermarks`, and that `parseSnapshotRow` is a per-row verifier; wire `frameLedgerView`/`frameEventsView` into `runReplay` or delete them and update `lat.md/runner-internals.md#Replay timelines and perturbation`.

---

## F7 — Low: posting ids are sequence numbers, so the "content-addressed" rescan claim is inaccurate

**File/symbol:** `src/farmbench/engine/ledger.ts#postLedgerEntry:171-178` builds `id: POST-${String(ledger.postings.length + 1).padStart(6,'0')}`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:145-146` comments that "content-addressed inserts make re-persistence idempotent," while `:169-176` throws `ledger posting X changed after commit` on a same-id/different-payload conflict. `src/farmbench/persistence/migrations.ts:31-38` keys `ledger` on `(run_id, posting_id)`.

**Live-caller chain:** any ledger-posting tool → `postLedgerEntry` → state postings → `writeSnapshotImpl:70` → `persistLedgerAndEvents` → `INSERT … ON CONFLICT DO NOTHING` + equality guard.

**`--seed 1` probe:** the full year produced `postingIdsUnique: true` and `wm.postingCount === postings.length === 393`, so the happy path is fine; the collision case is structural, not observed — a rollback that restores a shorter posting sequence and then posts a different entry at the same ordinal would be rejected as a post-commit edit rather than converging.

**Impact:** the documented convergence-on-reset promise (`RunStore.truncateRunAfter` at `run-store.ts:151-164`) depends on ids being content-derived. With sequence ids, a legitimate divergent rescan can throw an opaque error with no agent-visible recovery path.

**Fix:** derive posting/event ids from a hash of the canonical payload plus a stable ordinal (keeping uniqueness), or change the conflict rule to append a new id and advance the watermark instead of throwing; update the comment at `persistLedgerAndEvents:145-146` and `lat.md/persistence-formats.md#Snapshot storage module` to match the chosen behavior.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | 364 duplicate snapshot frames/year; `seekCursor` collapses each pair, so replay skips and duplicates rows |
| F2 | High | `readWatermarks`/`writeWatermarks` guard `ledger`/`events` tables no production code reads; cursor is inert |
| F3 | High | Retried `commitPhase` duplicates day logs/snapshots/transcripts and timeline ids |
| F4 | Medium | No watermark/cursor in `buildObservation` or any of 408 tools |
| F5 | Medium | Season path opens `snapshotMode:'nightly'`; cursor advances per night, not per commit |
| F6 | Low | `parseSnapshotRow` is a per-row hash verifier, not a cursor-bounded reader; two replay view helpers have no caller |
| F7 | Low | Sequence-based posting ids contradict the "content-addressed" rescan claim |
