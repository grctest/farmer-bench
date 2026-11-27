# Stage 7 — Replay read

**Design claim.** `lat.md/runner-internals.md#Replay timelines and perturbation` and `lat.md/persistence-formats.md#Snapshot storage module`: a reload of committed state reproduces the original rows exactly.

**Source-verified chain.**
- `run-store.ts#readSnapshotStates` (`:582-607`) selects `state_json, state_hash` ordered by `id` with `LIMIT/OFFSET`, and each row goes through `parseSnapshotRow` (`:599`) which recomputes the digest. Identical committed bytes yield identical parsed states.
- `run-store.ts#readRun` (`:355-388`) returns meta + `readLatestSnapshotImpl`; `readOpeningStateImpl` (`:876-888`) reads the immutable v8 `run_opening` row, also via `parseSnapshotRow`. Retention `pruneSnapshots` (`snapshot-storage.ts:30-58`) deletes old `state_snapshot` rows but cannot touch `run_opening` (migration v8, `migrations.ts:156-169`), so the scoring baseline survives pruning — covered by `tests/unit/persistence/run-store.test.ts:368`.
- Ledger/event evidence reload: `readLedgerRows`/`readEventRows` order by `tick, posting_id` / `start_tick, event_id` (`snapshot-storage.ts:268-284`) so row order is deterministic.
- Replay frame assembly: `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (`:225-242`) merges day logs, events and transcript, sorting by `tick → seq → id` (`:237-241`); its live caller is `cli/commands/timeline.ts:78-82`.

**What works.** Reload reproduces committed state and evidence in a deterministic order; a modified row is caught before it can enter a replay frame. The "same-state scoring shares one NAV fold" path (`engine/scoring.ts:981-993`) also makes same-input scoring bit-stable.

**What is broken/missing.** Replay timeline construction is read-only and deterministic, but there is no agent-facing `replay`/`get_replay_frame` tool in the dispatcher tool registry — `buildFullReplayTimeline` is reached only through the CLI `timeline` command. The persona can verify replay only out-of-band, not via the public tool surface. Also, no fixed-seed re-run was executed in this audit (bun unavailable), so bit-identity is a code-level claim only.

**Fix.** Expose a read-only `get_replay_frame` tool that returns the canonical frame hash for a requested tick, built from `snapshot(run).stateHash` and `buildFullReplayTimeline`.

**Evidence class:** source-verified. No runtime probe run.
