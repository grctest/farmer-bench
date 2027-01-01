# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/integrity/07-snapshot-watermark-farmer.md`.
Evidence classes: `source-verified` (live-caller chain) and `runtime-probed`
(fixed-seed `--seed 1` dispatcher/storage probe,
`probes/probe-watermark.seed1.out`).

Overall verdict: **partially ready** — the atomic exactly-once commit/cursor
write and hash-verified replay hold on the live phase-mode path; observability
of the cursor, rollback pruning, nightly-mode semantics, and agent reachability
of replay/rollback do not.

---

## F1 — High — Append cursor is invisible and has no production reader

**Evidence**

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) emits the
  `Observation` type at line 3859; neither references any watermark.
  `src/farmbench/tools/registry/observe.ts:328` (`get_observation`) only calls
  `buildObservation`.
- `src/farmbench/runner/dispatcher.ts:231` `SessionPersistence.store` is
  `Pick<RunStore, 'commitPhase' | 'checkpointRun' | 'truncateRunAfter'>` — it
  cannot read the cursor.
- `src/farmbench/persistence/run-store.ts:629` `readAppendWatermarks` (the only
  wrapper of `readWatermarksOrNull`, `snapshot-storage.ts:126`) has **zero
  production callers** (`rg readAppendWatermarks src/` returns only its
  declaration/implementation; the only other hit is a test/probe script).
- `src/farmbench/persistence/snapshot-storage.ts:114` `readWatermarks` is called
  only by `persistLedgerAndEvents` (line 168). `writeWatermarks` (line 146) only
  at line 240.
- Probe: `toolNamesMatchingCursorSurface = []`,
  `watermarkFieldsInObservation = false`.

**Impact** — the agent cannot tell whether a commit persisted or advanced the
cursor; stages 1–2 of the operational loop are unreachable through the public
tool surface.

**Fix (exact)**

1. `src/farmbench/runner/dispatcher.ts:231`: widen
   `SessionPersistence.store` Pick to include `'readAppendWatermarks'`.
2. `src/farmbench/tools/registry/observe.ts`: add a read-only tool entry (e.g.
   `get_commit_cursor`, domain `observe`) whose `invoke` receives a session
   context and returns
   `store.readAppendWatermarks(runId)` — `null` when persistence is absent (never
   fabricate `{0,0}`). Register it in `TOOL_REGISTRY` via the observe entries.
3. Optionally include the same snapshot in `sessionOperatorTelemetry`
   (`src/farmbench/runner/dispatcher.ts`). Do not put it in hashed `FarmState`.

---

## F2 — High — Rollback + rescan leaves orphan ledger/event rows beyond the cursor

**Evidence**

- `src/farmbench/persistence/run-store.ts:1306` `truncateRunAfterImpl` deletes
  day-log/snapshot/task/memory/grid/transcript rows, then resets
  `posting_watermark = 0, event_watermark = 0` (lines 1331-1334). It never
  deletes `ledger` or `events` rows.
- `src/farmbench/persistence/snapshot-storage.ts:293` `readLedgerRows` /
  `:304` `readEventRows` select every row for the run with no watermark filter.
- Probe (rollback section): after truncating one day and re-committing the
  checkpoint state, `watermark = 40`, `state.ledger.postings.length = 40`,
  `ledger` table = 47 rows, `readLedgerEvidence` = 47 rows, 7 orphans
  (`POST-000041`…). The dashboard reads these via
  `src/_elysia/app/src/routes/runs.ts:284` and filters by tick, but no filter
  removes future-branch rows at the terminal view.

**Impact** — the "cursor describes the appended prefix" invariant is false after
any rollback; audit/evidence readers see rows that never existed in the replayed
state. Not a scoring corruption (scoring reads snapshots) but a provenance hole.

**Fix (exact, choose one)**

- Preferred: in `truncateRunAfterImpl`, when `snapshotId` is available, load the
  checkpoint snapshot state (`readSnapshotImpl`-equivalent) and delete
  `ledger`/`events` rows whose `posting_id`/`event_id` is not in that state
  before resetting the watermarks; add a regression test extending
  `tests/unit/persistence/transcript-evidence.test.ts:94`.
- Alternatively: make `readLedgerRows`/`readEventRows` accept the committed
  cursor (`readWatermarksOrNull`) and return only that prefix, ordered by
  insertion rowid, and teach the routes to pass it.

---

## F3 — Medium — Nightly snapshot mode breaks "cursor advances once per commit"

**Evidence**

- `src/farmbench/persistence/run-store.ts:1408` `commitPhaseImpl` only calls
  `writeSnapshotImpl` when `snapshotMode === 'phase' || tick === 0 ||
  phase === 'night' || tick === TICKS_PER_CROP_YEAR` (lines 1424-1428). Because
  `writeSnapshotImpl` is the only caller of `persistLedgerAndEvents`, the cursor
  is untouched on daylight commits in nightly mode.
- Probe nightly section: after an `end_phase` commit with
  `state.ledger.postings.length = 3`, the cursor stayed at `2`; it jumped
  `2 → 19` at the night snapshot.

**Impact** — a reader/agent assuming per-commit cursor advancement sees a stale
cursor for up to three commits in nightly mode.

**Fix** — either (a) call `persistLedgerAndEvents` on every commit in nightly
mode (leaving snapshot cadence nightly), or (b) document in
`lat.md/persistence-formats.md#Snapshot storage module` and
`lat.md/runner-internals.md#Concurrency and commit helpers` that the cursor
advances per night checkpoint in nightly mode. Add a test for nightly-mode
cursor behavior.

---

## F4 — Medium — Replay ignores the cursor and is not on the agent tool surface

**Evidence**

- `src/farmbench/persistence/run-store.ts:662` `readSnapshotStates` reads all
  snapshots; `src/farmbench/runner/replay-cursor.ts:76` `openReplayCursor` never
  consults `posting_watermark`/`event_watermark`.
- Replay is exposed only via CLI (`src/farmbench/cli/commands/replay.ts`) and the
  dashboard route (`src/_elysia/app/src/routes/runs.ts:602`); no `TOOL_REGISTRY`
  entry (probe: `toolNamesMatchingCursorSurface = []`).
- `lat.md/provenance-integrity.md#Snapshot integrity` and
  `lat.md/persistence-formats.md#Snapshot storage module` describe cursor-driven
  append and a "replay reads exactly the committed rows" guarantee without
  clarifying that the guarantee is hash-based, not cursor-based.

**Impact** — the prompt's stage 7 ("replay probe") cannot be run by an agent
during a session, and the docs over-attribute the guarantee.

**Fix** — add a read-only replay tool (e.g. `get_replay_frame` /
`diff_replay_frames`) or correct the docs to attribute replay exactness to
`parseSnapshotRow` hashing + write-side dedupe
(`writeSnapshotImpl` reuse + `appendDayLogImpl` dedupe) rather than the cursor.

---

## F7 — Medium — Rollback path is dead in production

**Evidence**

- `src/farmbench/runner/session-snapshot.ts:102` `restoreSessionMutable` is
  re-exported at `src/farmbench/runner/dispatcher.ts:108` but has no caller in
  `src/` (only tests). `lat.md/tools.md#Dispatcher sessions` states it is unused.
- No CLI command calls `truncateRunAfter`.

**Impact** — the prompt's stage 6 ("force a rollback and rescan") is not
reachable by an AI agent; the seam is only exercised by tests.

**Fix** — either expose an explicit operator/CLI rollback action, or record in
the design docs that rollback is an internal/testing seam. Do not claim an agent
can probe it through the public tool surface.

---

## F5 — Low — `readWatermarks` conflates "no metadata row" with a real zero

**Evidence** — `src/farmbench/persistence/snapshot-storage.ts:114` returns
`readWatermarksOrNull(...) ?? {postingCount: 0, eventCount: 0}`; the safer
`readWatermarksOrNull` (line 126) is undocumented in
`lat.md/persistence-formats.md#Snapshot storage module` and unused in production.

**Fix** — document `readWatermarksOrNull`, deprecate/guard `readWatermarks`, and
make `writeWatermarks` assert `result.changes === 1` so a missing `run_meta` row
fails loudly.

---

## F6 — Low — Checkpoint does not capture the append cursor; rolls always rescan

**Evidence** — `checkpointRunImpl` (`run-store.ts:1264`) captures only
day-log/snapshot/transcript ids; `truncateRunAfterImpl` resets the cursor to 0
unconditionally (lines 1331-1334), even when the checkpoint is at the head.

**Fix** — extend `RunCheckpoint` with `postingWatermark`/`eventWatermark` and
restore them on truncate; only force a rescan when the checkpoint precedes the
current cursor.

---

## What passed (no finding)

- `writeWatermarks` + append + snapshot share one transaction
  (`commitPhaseImpl`, `run-store.ts:1408`): no gap/double on the phase-mode path.
- Commit retry does not double-advance the cursor or duplicate snapshots
  (probe `commitRetryProbe`; `writeSnapshotImpl` reuse at
  `snapshot-storage.ts:80-85`; `appendDayLogImpl` dedupe at
  `run-store.ts:1458-1468`).
- `parseSnapshotRow` fails closed on missing/mismatched hashes and re-runs
  `assertStateInvariants`.
- Replay frames are duplicate-free (probe `replayProbe`).
- Existing unit coverage: `tests/unit/persistence/integrity.test.ts:186` passes.


---

## Implementation status (2026-12-31)

All findings are implemented and verified unless noted. Evidence commands and
results are recorded in [verification.md](verification.md).

### F1 — High — Append cursor observable — **Implemented and verified**

- `src/farmbench/runner/dispatcher.ts`: widened `SessionPersistence.store` Pick
  with `readAppendWatermarks`, `readSnapshotStates`, `listSnapshots`, `db` and
  the reader surface; tool context now carries `store` (`RunStoreReader`).
- `src/farmbench/tools/registry/observe.ts`: added read-only
  `get_commit_cursor` (order 6.57, phase `*`) returning
  `store.readAppendWatermarks(runId)` or `watermarks: null` with
  `persisted: false` when no store is attached (never a fabricated zero).
  `get_commit_integrity` also continues to return `watermarks`.
- `src/farmbench/tools/input-schema-fallbacks.ts`: recorded the
  `get_replay_frame` arg surface so the strict argument policy honours its
  paging/tick arguments.
- `tests/unit/tools/registry-inventory.test.ts`: added the two new tool names.
- `lat.md/tool-catalog.md`, `lat.md/tools.md`: documented both tools.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` — "get_commit_cursor
  returns null without persistence and the cursor with one" (pass).

### F2 — High — Rollback leaves orphan ledger/event rows — **Implemented and verified**

- `src/farmbench/persistence/run-store.ts`: `truncateRunAfterImpl` now loads and
  hash-verifies the checkpoint snapshot (`readSnapshotState`), prunes ledger and
  event rows not present in that state (`pruneAppendTables`), then restores the
  cursor. `readSnapshotWatermarks` was replaced by the verified reader.
- `lat.md/persistence-formats.md`, `lat.md/provenance-integrity.md`,
  `lat.md/persistence.md`: updated the "retained by design" wording.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` — "truncateRunAfter
  removes ledger/event rows from the discarded branch" (pass; orphan count 0).
- Probe rerun: `orphanLedgerRowCount = 0` (was 7).

### F3 — Medium — Nightly mode skips cursor advance — **Implemented and verified**

- `src/farmbench/persistence/run-store.ts`: `commitPhaseImpl` calls
  `persistLedgerAndEvents(db, runId, state)` on every commit that does not take a
  snapshot, so the append cursor advances on every commit while snapshot cadence
  remains nightly.
- `lat.md/runner-internals.md`, `lat.md/persistence-formats.md`,
  `lat.md/persistence.md`: documented nightly cursor semantics.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` — "every commit
  advances the cursor even when no snapshot is written" (pass).
- Probe rerun: nightly cursor advanced `2 → 3 → 11` with snapshots unchanged at
  daylight commits.

### F4 — Medium — Replay not on agent surface / docs over-attribution — **Implemented and verified**

- `src/farmbench/tools/registry/observe.ts`: added read-only `get_replay_frame`
  (order 6.58, phase `*`) that pages hash-verified snapshots via
  `openReplayCursor` or returns `diffFrames` for `fromTick`/`toTick`.
- `lat.md/persistence-formats.md`, `lat.md/provenance-integrity.md`: clarified
  that replay exactness is enforced by state hashes and write-side dedupe, not by
  the append cursor.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` — "get_replay_frame
  pages frames and diffs two ticks" (pass).
- Replay probe still shows 0 duplicate ticks and 0 repeated diff adds.

### F5 — Low — `readWatermarks` conflates missing row with zero — **Implemented and verified**

- `src/farmbench/persistence/snapshot-storage.ts`: `writeWatermarks` now throws
  `PersistedDataError` when the `UPDATE` does not touch exactly one `run_meta`
  row; `readWatermarksOrNull` is documented as the display-safe reader and
  `readWatermarks` is marked deprecated; `persistLedgerAndEvents` uses the
  null-preserving reader.
- `lat.md/persistence-formats.md`: documented `readWatermarksOrNull` and the
  write guard.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` — "fails loudly
  when the run has no metadata row" (pass).

### F6 — Low — Checkpoint did not capture the append cursor — **Implemented and verified**

- `src/farmbench/persistence/run-store.ts`: `RunCheckpoint` and
  `checkpointRunImpl` now capture `postingWatermark`/`eventWatermark`; the
  `truncateRunAfter` type/signature accepts the full `RunCheckpoint` and prefers
  the captured cursor (falling back to the checkpoint snapshot lengths).
- `lat.md/persistence.md`: documented cursor capture.
- Tests: `tests/unit/persistence/snapshot-watermark.test.ts` asserts
  `checkpoint.postingWatermark`; existing truncate-watermarks test passes.

### F7 — Medium — Rollback path reachability — **Implemented and verified**

- `restoreSessionMutable` is live through `invokeBatch` (a rejected call restores
  the pre-batch snapshot and calls `truncateRunAfter`); `lat.md/tools.md` and
  `lat.md/runner-internals.md` document this. The operator/test store API remains
  the only arbitrary rollback path; no destructive rollback tool was added to the
  agent surface by design. The audit F7 claim that the seam is unused is no
  longer true in the current tree.

### Stale reference artifacts

Adding `get_commit_cursor` and `get_replay_frame` changes the generated tool
manifest (`docs/reference/tools/*.json`, `bun run api:manifest`). Those files
were not regenerated in this pass per the task's no-regeneration rule; the
comparability impact is limited to tool-catalog snapshots (no run/golden state
or seed-1 reference hash changed). Regenerate with `bun run api:manifest` when
the tree is ready.
