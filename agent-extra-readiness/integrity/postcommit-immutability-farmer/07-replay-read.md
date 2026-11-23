# Stage 7 — Replay read

## Question

Does a reload of committed state reproduce the original rows exactly?

## Intended contract (docs)

`lat.md/persistence-formats.md#Persistence formats:3-5` says "every read re-validates and re-hashes." `lat.md/simulation#Determinism:19-23` says seed-addressed draws make replays bit-identical. `lat.md/cli-and-operations.md#Replay and reporting:19-23` says replay steps persisted runs and `run-store.ts#readSnapshotStates` returns every snapshot state in commit order. `lat.md/runner-internals.md#Replay timelines and perturbation:73-77` says replay frames expose committed state for inspection.

## What works

- **Small-run full replay is exact.** `persistence.ts` committed 12 phases (13 snapshots) and reported `replayOk:true`, `replayHashesMatch:true`, with all 13 rows readable through `readSnapshotStates`.
- **Full-season retained frames are exact.** `full-year-v2.ts` (1460 ticks) reported `framesReadable:8`, `framesHashConsistent:true`; `replay-check.ts` confirmed frame ticks `[1453…1460]`, posting counts `[391,391,391,392,392,392,392,393]`, event count 3 on every frame, and `readLatestSnapshot`/`readRun` both returning tick 1460 with 393 postings and 3 events. The terminal reload reproduces the committed rows.
- **Commit ordering is stable.** `writeSnapshotImpl:73-74` serializes once with `canonicalStringifyCached(state)` and hashes exactly those bytes with `sha256HexUtf8`, so the hash is bound to the bytes actually stored (`persistence-formats.md#Snapshot storage module:43-47`).
- **Pruning is bounded and ordered.** `pruneSnapshots:31-60` keeps the newest `retention` snapshot rows and removes dependent tasks/memory/grid rows; the retention-8 probe still exposed the newest 8 frames in ascending commit order.
- **Legacy migration is fail-closed.** `backfillOpeningStates:881-918` skips a store whose earliest snapshot is not tick 0, so an invented opening cannot silently change replay identity.

## What is broken or missing for an AI agent

- **Replay verifies only the snapshot row.** `parseSnapshotRow` hashes `state_json`; it does not recompute the `ledger`/`events` table rows. A tampered normalized row therefore survives replay without a mismatch (stage 6). The claim "reload reproduces the original rows exactly" holds for `state_json`-embedded postings/events but is **not enforced** for the durable normalized tables.
- **A measurement artifact worth recording:** the first full-year probe's `terminalPostingsReproduce:false` was caused by comparing `JSON.stringify` of canonicalized parsed state (sorted keys) against in-memory insertion order. Value-level checks (counts, ids, clocks, hashes) all passed. Future probe scripts must compare canonical forms, not raw `JSON.stringify`.
- **No replay tool for the agent.** Replay is exposed only through operator CLI commands (`cli/commands/replay.ts#runReplay`, `#runReplayDiff`, `cli/commands/timeline.ts#runTimeline`); no dispatcher tool returns a frame or a diff. An agent cannot confirm a reload itself.
- **Retention hides history.** With `snapshotRetention:8`, only 8 of 1460 committed frames remain readable; pruning intentionally drops earlier evidence even though `truncateRunAfter` retains ledger/event rows by design (`run-store.ts:151-164`).

## Fix

1. Verify normalized row hashes on replay too: `readSnapshotStates` should call the stage-6 `verifyCommittedRows` once per run before returning frames, so replay fails closed on any table-row tamper.
2. Add a read-only `get_replay_frame`/`get_snapshot_integrity` dispatcher tool returning frame tick, state hash, posting/event counts, and verification status.
3. Document the retention tradeoff in `lat.md/persistence-formats.md#Snapshot storage module`: retained snapshots are bounded, so a full 1460-frame replay requires `snapshotRetention:0`.
4. Standardize probe comparisons on `canonicalStringify` to avoid false negatives from key ordering.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`, `#pruneSnapshots:31-60`, `#writeSnapshotImpl:64-99`; `src/farmbench/persistence/run-store.ts#readSnapshotStates:573-598`, `#truncateRunAfter:151-164`, `#backfillOpeningStates:881-918`; `src/farmbench/cli/commands/replay.ts#runReplay`; probes `persistence.ts`, `full-year-v2.ts`, `replay-check.ts`.
