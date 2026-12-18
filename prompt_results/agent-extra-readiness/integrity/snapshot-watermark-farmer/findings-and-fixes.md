# Findings and fixes

Severity-ranked, source-verified (no runtime probe; the operator brief forbids tests and long simulations). Each finding cites a file/symbol pair and its live-caller chain. Counts: **1 High, 5 Medium, 9 Low.**

Legend: *live chain* = production callers traced from an entry point; *latent* = the defect is not reachable today but the contract it relies on is unenforced.

---

## F-01 (High)

**Every nightly grid snapshot re-serialises the full 1 m raster, so a persisted 365-day season grows multi-GB against an 8 GiB archive cap.**

- Where: `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }`. `record` comes from `engine/spatial/grid-tick.ts#snapshotFieldGrid` → `engine/spatial/io.ts#snapshotGrid`, which copies every raster layer (`layers[name] = Array.from(field.layers[name])`), both weight arrays, six `runningDayQ` channels, `qDay`, `dirtyBits`, plus `thermalUnweighted`/`thermalCount`. `encodeAllLayerDeltas` only *adds* dirty-chunk deltas on top.
- Live chain: `season/attempt.ts#executeAttemptInner` opens the store with `snapshotMode: 'nightly'` and `snapshotRetention: 730` → `runner/session-commit.ts#commitSessionPhase` → `persistence/run-store.ts#commitPhaseImpl` (snapshot on every night) → `persistence/snapshot-storage.ts#writeSnapshotImpl` → `persistGridSnapshots`. On the archive side: `season/attempt.ts` → `persistence/archive.ts#writeRunArchiveManifest` → `buildRunArchive` (walks `run.sqlite`) against `DEFAULT_ARCHIVE_LIMITS.maxTotalBytes = 8 GiB`.
- Impact (estimated): opening field `F-001` is 200 m × 809 m = 161,800 cells; `GridTickSnapshot` carries ≈30 arrays of that length. Per night that is ≈9.7 MB at an absolute 2-chars-per-number floor, ≈39 MB at 8 chars, ≈78 MB at 16 chars. Over 365 unpruned nights: ≈3.5 GB / ≈14 GB / ≈28 GB. Any realistic float serialization exceeds 8 GiB, and `writeRunArchiveManifest` then throws `ArchiveLimitError` after the season has been played. Even the floor is within a factor of ~2.5 of the cap before state snapshots, tasks, memory and WAL.
- Fix: store the base raster once per field (first record or tick 0) and bind later records to it by base id, storing only `deltas`; or persist rasters as compressed BLOBs rather than JSON number arrays; or compact grid history into the newest snapshot on prune. Add a budget check (`estimateGridMB`-style) before persisting and a test that a 365-night synthetic append stays under a declared cap.

---

## F-02 (Medium)

**`parseSnapshotRow` accepts a NULL `state_hash`, so clearing the hash column downgrades snapshot tamper detection.**

- Where: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (returns `stateHash: stored ?? recomputed` when `stored === null`), contrasted with `#parseHashedRow`, which throws `ROW_HASH_MISMATCH` on NULL because v10 backfills every row.
- Live chain: `persistence/run-store.ts#readSnapshotStates` → `parseSnapshotRow`; `runner/replay-cursor.ts#openReplayCursor` → `readSnapshotStates`; `run-store.ts#readLatestSnapshot`/`#readRun` and `snapshot-storage.ts#readLatestSnapshotImpl` → `parseSnapshotRow`; `cli/commands/replay.ts#runReplay`/`#runReplayResume`.
- Impact: after `openRunStore` there is no legitimate NULL hash (read-only opens require the latest schema; read-write opens run the v5 backfill), so the branch is fail-open against exactly the corruption the hash exists to detect. It requires DB write access, but so does the rest of the tamper model.
- Fix: throw `PersistedDataError('STATE_HASH_MISMATCH', …)` when `row.state_hash` is null in `parseSnapshotRow`; migration/backfill callers already use `parsePersistedState` directly and are unaffected.

---

## F-03 (Medium)

**The append watermark is a positional count over arrays the engine rewrites in place, and the payload-equality guard cannot see rewrites below the cursor.**

- Where: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` slices `state.ledger.postings.slice(watermarks.postingCount)` (and the same for events). Rewriters: `engine/agronomy.ts#withWeedOrderTags` (live call `agronomy.ts:2222`) and `engine/crop-plan.ts#withPostingFieldId` (live calls `crop-completion-harvest.ts:515`, `:556`) map over `ledger.postings` and return new posting objects with the **same ids** past a captured `beforeCount`.
- Live chain: `runner/session-commit.ts#commitSessionPhase` → `run-store.ts#commitPhaseImpl` → `writeSnapshotImpl` → `persistLedgerAndEvents`; the rewrite helpers run inside the agronomy/harvest tick before the commit.
- Impact (latent): today every rewrite happens in the tick that created the posting, before its first commit, so no stored row diverges. But "a persisted posting never changes" is neither asserted nor documented on `FarmState.ledger`. A future rewrite after a commit would be invisible to both the slice and the equality guard, silently desynchronising the ledger evidence table from the state replay/scoring reads.
- Fix: persist the last appended posting/event id and assert the array prefix still ends with it (or compare the element at `watermark - 1`); alternatively add an engine invariant that ledger postings are append-only and document the precondition. The count alone is insufficient.

---

## F-04 (Medium)

**`restoreSessionMutable` has no production caller, while `invokeBatch` deep-clones the whole grid store on every round for a restore that never happens.**

- Where: `src/farmbench/runner/dispatcher.ts#invokeBatch` calls `snapshotSessionMutable(session)` but only reads `idempotency`, `snapshotPhaseFor`, `run.state.clock.ticks` and `roundsUsed`. `runner/session-snapshot.ts#snapshotSessionMutable` → `cloneGridStore` deep-clones every `GridFieldEntry` (`structuredClone` of ~30 Float32Arrays of 161,800 cells for `F-001`). `restoreSessionMutable` is called only by `tests/unit/zz-todo-v3-contracts.test.ts`.
- Live chain: `providers/session.ts#runProviderDay` → `invokeBatch` per round (no `restoreSessionMutable` anywhere in `src/`; the dispatcher only re-exports it).
- Impact: (a) the documented transactional-batch rollback does not exist in production; a failed batch keeps partial effects; (b) every round pays a multi-MB deep clone for nothing.
- Fix: either call `restoreSessionMutable` on batch failure (all-or-nothing), or reduce `snapshotSessionMutable` to the fields `invokeBatch` reads and delete the dead restore export. The docs state calls apply independently, so the second option matches the intended contract.

---

## F-05 (Medium)

**A resumed season re-executes in-flight attempts under the same run id against an existing run store, so `createRun` fails instead of continuing the committed cursor.**

- Where: `src/farmbench/season/orchestration.ts#orchestrateSeason` builds `working = ordered.filter(a => !resumed.has(a.runId))` from `readResumableManifests` (`season/progress.ts`), which only reuses `completed`/`failed` events carrying a manifest; a killed attempt has only a `started` event. `season/attempt.ts#executeAttemptInner` then calls `createManagedRun` → `persistence/run-manager.ts#createManagedRun` → `run-store.ts#createRun` → `INSERT INTO run_meta (run_id …)`, where `run_id` is `run_meta`'s PRIMARY KEY (`persistence/migrations.ts` v1). `createRunDirectory` reopens the existing directory (`mkdir` recursive).
- Live chain: `season/cli.ts#runSeasonCli` → `orchestrateSeason` (with `resume: true`) → worker → `executeAttempt`.
- Impact: resume after an unclean shutdown records a harness failure for the in-flight attempt and abandons its committed snapshots/ledger; a same-seed replacement gets a different run id. No scored evidence is corrupted (the failure is non-rankable), but the committed cursor cannot be continued.
- Fix: in `executeAttemptInner`, if the run store exists, resume it (`readLatestSnapshot` + `readLatestGridSnapshots` + `checkpointRun` cursors) instead of `createRun`; or allocate a fresh run id for the retry and retain the old directory as evidence. Also append an `interrupted` progress event for in-flight attempts before re-execution.

---

## F-06 (Medium)

**`replay --resume --until-day` restores the newest snapshot, so any earlier target is unreachable and `--strict` always reports inequality.**

- Where: `src/farmbench/cli/commands/replay.ts#runReplayResume` sets `resumeAt = snapshots.at(-1)`, `target = [...snapshots].reverse().find(e => e.clock.day <= untilDay)`, then loops only while `session.ticks < target.tick`. For `untilDay` earlier than the newest day, the loop does nothing and `resumedStateHash` (newest) is compared with `uninterruptedStateHash` (`target.stateHash`) → `equal: false`, exit 1 under `--strict`.
- Live chain: `cli.ts#runCli` → `runReplay` (`--resume`) → `runReplayResume`.
- Impact: the strict replay verification flag is vacuous for the latest day and always-failing for a past day; it cannot verify a historical cursor.
- Fix: construct the session from the target snapshot (or from the last snapshot at/before `untilDay`) and compare like with like; or reject past `--until-day` values with exit 2 and document the option as forward-only.

---

## F-07 (Low)

**The live provider-turn batch path prunes retention outside its insert transaction; the documented atomic path has no caller.**

- Where: `src/farmbench/persistence/run-store.ts#recordProviderTurns` inserts in `db.transaction` but runs the retention `DELETE` afterwards. `#recordProviderTurn` (single) is atomic but is never called from `src/` (the provider's local `recordProviderTurn` in `providers/session.ts` is a different function).
- Live chain: `providers/session.ts` batches turns → `store.recordProviderTurns(runId, batch)`.
- Impact: a failed prune leaves `provider_turn` above `PROVIDER_TURN_RETENTION` (5,000) until the next batch; bounded-growth guarantee is weakened, no data loss.
- Fix: move the prune into the same `db.transaction` as the inserts (as the single-turn method already does).

---

## F-08 (Low)

**Watermark values are unvalidated: a negative count makes `slice` read from the array end, `writeWatermarks` ignores its `changes` count, and a missing meta row reads as zero.**

- Where: `src/farmbench/persistence/snapshot-storage.ts#readWatermarks`/`#writeWatermarks`/`#persistLedgerAndEvents`.
- Live chain: `commitPhaseImpl` → `writeSnapshotImpl` → `persistLedgerAndEvents`.
- Impact: `state.ledger.postings.length < watermarks.postingCount` is false for a negative watermark, so `slice(negative)` takes the tail and earlier unpersisted rows would be skipped; the next write self-heals to a non-negative length, but the skipped range is never re-checked. A missing row silently no-ops the UPDATE (permanent rescan, no correctness loss).
- Fix: validate both counts as non-negative safe integers on read (throw `PersistedDataError` otherwise) and assert `changes === 1` on write.

---

## F-09 (Low)

**Rollback zeroes watermarks instead of restoring checkpoint counts, forcing a full rescan.**

- Where: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (`UPDATE run_meta SET posting_watermark = 0, event_watermark = 0`).
- Live chain: `runner/session-snapshot.ts#restoreSessionMutable` → `truncateRunAfter` (test-only caller).
- Impact: O(n) rescan on the next commit; correct because inserts are idempotent. The reset is also what makes a divergent re-commit fail loudly.
- Fix: capture the checkpoint's posting/event counts (`checkpointRun` can return them) and restore those; keep the zero reset only when the array is shorter than the checkpoint.

---

## F-10 (Low)

**The append cursor is unobservable: `readWatermarks`/`writeWatermarks` are unreferenced exports by the project's own ratchet and no tool, observation or dashboard route reads them.**

- Where: `scripts/unused-exports-baseline.json` lines 196–197 list `src/farmbench/persistence/snapshot-storage.ts:readWatermarks` and `:writeWatermarks`; the only consumers are in the same file. `src/farmbench/engine/observe.ts#Observation` exposes clock and rounds but no cursor; `tools/registry/grid.ts#gridToolEntries` exposes only a grid `snapshotId`; `_elysia/app/src/routes/runs.ts` exposes `saveCursor` from `checkpointRun` (derived, not persisted).
- Live chain: `persistLedgerAndEvents` only.
- Impact: an agent or operator cannot see whether the append cursor is current before a commit; under the audit's "metric that cannot change a decision" rule this is a documented-but-unobservable record. It does not block play.
- Fix: either make the helpers module-private (shrinking the baseline) or surface them through the integrity view (`saveCursor` already has a home) so the cursor is inspectable.

---

## F-11 (Low)

**Several recovery APIs on the run store have no caller.**

- Where: `src/farmbench/persistence/run-store.ts#appendTranscriptEntries` (documented "recovery paths only"), `#recordProviderTurn` (single-turn), `#readEventEvidence` (superseded by `#listEventEvidenceWithSeq`).
- Live chain: none in `src/`.
- Impact: dead surface that implies recovery behaviour the system does not use; adds maintenance risk.
- Fix: delete or wire them; if kept as an external contract, document that no internal path uses them.

---

## F-12 (Low)

**The final tool call's transcript entry is never persisted.**

- Where: `src/farmbench/runner/dispatcher.ts#invokeToolInternal` calls `recordTranscriptEntry` *after* `invokeToolCore` returns; `invokeToolCore` performs the phase commit inside `advanceInteractivePhase`. `session-commit.ts#commitSessionPhase` commits only up to `persistedTranscriptLength` and the run ends afterwards.
- Live chain: `providers/session.ts#runProviderDay` → `invokeBatch` → `invokeToolInternal`.
- Impact: the very last `end_phase`/`end_day` call is absent from `transcript_entry` on the final commit. Provider-turn evidence still records it, so this is an evidence-completeness gap, not data loss in scoring.
- Fix: append the transcript entry before committing, or flush the remaining transcript slice at attempt finalization (e.g., in the terminal `writeSnapshot` path).

---

## F-13 (Low)

**Error typing is inconsistent on the persistence read boundary.**

- Where: `snapshot-storage.ts#parseSnapshotRow` throws `PersistedDataError`; `run-store.ts#listSnapshotsImpl` throws a bare `TypeError` for NULL metadata; `grid-snapshots.ts#restoreGridSnapshotsForReplay` propagates `RangeError` from `restoreFieldGrid`.
- Live chain: `routes/runs.ts` and `cli/commands/replay.ts` consume these readers.
- Impact: the same class of corruption (incomplete/legacy metadata) surfaces as a different error class depending on the reader, so callers cannot branch on "persisted-data corruption" uniformly.
- Fix: wrap all persisted-row failures in `PersistedDataError` with the appropriate code; keep `TypeError`/`RangeError` for programming faults.

---

## F-14 (Low)

**Grid replay/status reads bind to the newest snapshot, not the newest snapshot that carries grid rows.**

- Where: `src/farmbench/persistence/grid-snapshots.ts#latestGridSnapshotId` (`SELECT id FROM state_snapshot ... ORDER BY id DESC LIMIT 1`) → `readLatestGridSnapshots` → `gridSnapshotStatus`/`restoreGridSnapshotsForReplay`/`getGridStatus`. `_elysia/app/src/sessions/manager.ts#HumanSession.finalize` writes a terminal snapshot without grid records (`writeSnapshot(identity.runId, toolSession.run.state)`, line 1162), unlike `season/attempt.ts` terminal/failure writes which pass `snapshotSessionGrid(session)`.
- Live chain: `routes/runs.ts`/`cli/commands/replay.ts`/`tools/registry/grid.ts` → `readLatestGridSnapshots`; `_elysia sessions/manager.ts#HumanSession.finalize`.
- Impact: after a mid-phase stop (terminal state differs from the last phase commit) the newest snapshot has no grid rows and grid views/restores read empty instead of the last committed raster; the tick-0 opening snapshot has the same property before the first commit. AI attempts are unaffected.
- Fix: resolve `MAX(snapshot_id) FROM grid_snapshot WHERE run_id = ?`, or always pass grid records on terminal writes.

---

## F-15 (Low)

**`seekCursor` assumes one frame per tick, but reflection and night snapshots can share a tick.**

- Where: `src/farmbench/runner/replay-cursor.ts#seekCursor` binary-searches `tick <= target` over frames ordered by row id; `runner/phase-advance.ts#persistReflectionResolution` commits a reflection snapshot at the current (post-night) tick.
- Live chain: `cli/commands/replay.ts#runReplayDiff` → `openReplayCursor` → `seekCursor`.
- Impact: for a tick with two frames the search selects the later-inserted one (reflection) rather than the phase frame; cash/NAV usually agree, but a diff anchored at that tick can name a different state than intended.
- Fix: define and document a tie-break (e.g., last frame at tick T), or address frames by `(tick, id)`.

---

## Verdict

The narrow exactly-once guarantee **holds on the live commit path**: one transaction per commit, content-addressed inserts with a payload-equality guard, snapshot/day-log dedupe, and a lossless snapshot-driven replay. It is **not proven end-to-end for a persisted 365-day season**, and the strongest reason is F-01: the grid snapshot wire format re-stores the full raster every night, which plausibly exceeds the 8 GiB archive cap and would fail a full season at archive time. F-05/F-06/F-02/F-03/F-04 are the next fixes.
