# Findings and fixes

Ranked by severity. Evidence class `source-verified` unless noted. No runtime probe was authorized.

## F-07-1 (Medium) The watermark is an array-length cursor, not a committed-row identity

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (149-160, 184-220); `#readWatermarks` (111-126).
- Why: the cursor is `state.ledger.postings.length` / `state.events.length`. The append loop assumes the committed prefix is immutable and in the same order. A same-length reorder, or an in-place mutation at an index below the cursor, is skipped entirely; the code does not compare the prefix against the stored rows. (The mutation half overlaps F-06-2.)
- Fix: store the last committed posting/event id (or a digest of the prefix) and verify the stored prefix matches the state prefix before appending; or key the cursor to the ordered id set.
- Regression: positive — a reordered state array is detected and the commit is refused. Negative — an append-only state commits without rescanning the whole prefix.
- Re-verified: `snapshot-storage.ts:155-160` derives the start indexes from the array lengths, `184-201`/`203-221` append only from those indexes, and `222-229` writes the new lengths (source-verified). Read-time row hashes (`parseHashedRow`, 232-248) verify stored rows against their own digests but never compare the stored prefix with the in-memory state prefix, so a same-length reorder or in-place edit below the cursor stays silent.

## F-07-2 (Medium) Retained rows from rolled-back commits leak into unbounded replay reads

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (1076-1124); `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`/`#readEventRows` (266-284).
- Why: rollback deletes day logs, snapshots, tasks, memory, grid and transcript, but deliberately keeps ledger/event rows and resets the watermarks. `readLedgerRows`/`readEventRows` select every row for the run with no cursor or snapshot bound, so an export or replay of rows can include postings/events that no surviving snapshot contains.
- Fix: either delete rows beyond the checkpoint on rollback, or bound row reads by the surviving snapshot range / expose the retained tail as an explicit `orphanedRows` view.
- Regression: positive — after rollback, the row reader returns only rows covered by surviving snapshots. Negative — a normal run's row set is unchanged.
- Re-verified: `run-store.ts:1102-1114` still resets both watermarks while retaining ledger/event rows (source-verified). Corrected consumer scope: `readLedgerRows` reaches only the operator dashboard evidence view through `readLedgerEvidence` (`src/_elysia/app/src/routes/runs.ts:112-117,490`), which filters by frame tick and keeps at most 200 rows (`runs.ts:55,119-127`); the event rows reach the dashboard (`runs.ts:491-496`) and the `timeline` CLI (`src/farmbench/cli/commands/timeline.ts:38-42`), which reads every event row for the run with no cursor bound (`run-store.ts:874-901`). Replay frames (`src/farmbench/runner/replay-cursor.ts`) do not read these tables, so "replay of rows" should read "timeline/event export". Severity unchanged: the timeline is an agent/operator-facing view that can mix retained rows from an abandoned branch.

## F-07-3 (Medium) Divergent re-run after rollback can hard-fail on a reused id

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (1102-1114); `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (190-220).
- Why: after rollback the watermark is 0 and retained rows remain. If the new trajectory reuses a posting/event id with different bytes (counter-derived ids), the conflict check throws `changed after commit`, aborting the whole commit. That is correct immutability but contradicts the "re-run converges" intent when ids collide.
- Fix: namespace ids per attempt epoch, or catch the conflict and surface a typed recoverable error with the conflicting id.
- Regression: positive — rollback then a divergent re-run completes. Negative — the same id with the same bytes is still a no-op.
- Re-verified: `src/farmbench/engine/ledger.ts:203-253` stores `nextPostingSequence` in `LedgerState` and the snapshot restores it, so after a rollback the next postings deterministically reuse `POST-` ids that the retained ledger table already holds; `snapshot-storage.ts:190-200` then throws on the first payload that differs (source-verified). The finding is therefore structural, not merely possible.

## F-07-4 (Low) Watermark is not observable to the agent

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (111-126); no consumer in `src/farmbench/tools` or `src/farmbench/engine` observation.
- Why: `readWatermarks` is only called internally by `persistLedgerAndEvents`. The agent cannot see the cursor, so it cannot reason about committed versus pending rows.
- Fix: expose a read-only integrity summary (posting/event watermark, row counts) on the observation/replay surface.
- Re-verified: a grep for `watermark` over `src/farmbench/tools` and `src/farmbench/engine/observe.ts` returns no consumer, and the only caller of `readWatermarks` is `persistLedgerAndEvents` (`snapshot-storage.ts:151`) (source-verified).

## F-07-5 (Low) `writeWatermarks` silently no-ops when the run_meta row is missing

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#writeWatermarks` (129-140).
- Why: a bare `UPDATE run_meta ... WHERE run_id = ?` affects zero rows if the run row is absent, leaving the cursor at 0. This only causes repeated rescans (no loss), but the failure is silent.
- Fix: check `changes === 1` and throw a typed error otherwise.
- Re-verified: `snapshot-storage.ts:129-140` still ignores the update result (source-verified). `run_meta` is inserted by `createRun` (`run-store.ts:330-343`), so the no-op needs a corrupt or foreign store rather than a normal path; severity stays Low.

## F-07-6 (Low) Cursor advances per snapshot, not per phase commit

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (1196-1203); `snapshot-storage.ts#writeSnapshotImpl` (62-68).
- Why: `persistLedgerAndEvents` runs only when a snapshot is taken (`snapshotMode === 'phase'`, tick 0, Night, or the year-boundary tick). In nightly mode, intra-day phases commit day logs but not ledger/event rows or the cursor. The claim "cursor advances exactly once per commit" is therefore true per snapshot write, not per phase commit. Durability is not lost (state is in the day log), but the cursor lags the in-memory arrays.
- Fix: document the cadence, or persist ledger/events on every phase while keeping the snapshot cadence separate.
- Re-verified: `commitPhaseImpl:1196-1203` still gates the snapshot on those four conditions (source-verified). Corrected detail: the store default is `snapshotMode: 'phase'` (`run-store.ts:296`), so every phase advances there; the lag applies to season attempts, which open the store with `'nightly'` (`src/farmbench/season/attempt.ts:445`).

## New findings (enhancement pass)

None: the source checks above found no additional defect in this lens.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F-07-1 | Confirmed |
| F-07-2 | Corrected (consumer scope; severity unchanged) |
| F-07-3 | Confirmed (strengthened: id reuse is deterministic after rollback) |
| F-07-4 | Confirmed |
| F-07-5 | Confirmed |
| F-07-6 | Corrected (snapshot-mode detail) |

Totals: 4 confirmed, 2 corrected, 0 invalidated, 0 new. All evidence is `source-verified`; runtime was not re-probed. Overall verdict unchanged: Partially functional.
