# Stage 7 — Replay read

A reload must reproduce the original committed rows exactly.

**What works (`source-verified`).** `readSnapshotImpl` / `readLatestSnapshotImpl` (`snapshot-storage.ts:353-377`) select the oldest/newest row and pass it through `parseSnapshotRow`, so every replay frame is hash- and invariant-checked. `readLedgerRows`/`readEventRows` (`:266-284`) order by `tick, posting_id` / `start_tick, event_id` and verify every digest. `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` merges persisted day logs and events with deterministic ordering (documented in `lat.md/runner-internals.md#Replay timelines and perturbation`, `committed-artifact` tests in `nightly-harness.ts`).

**What is broken/missing.** Replay of migrated pre-v10 rows cannot detect substitution because their digests are NULL (F1/F4); the agent cannot independently confirm bit-identity because no hash is exposed in `Observation` (F2).

**Fix.** Backfill hashes (F1), reject NULL at v10+ (F4), surface `stateHash` to the agent (F2). See `findings-and-fixes.md`.
