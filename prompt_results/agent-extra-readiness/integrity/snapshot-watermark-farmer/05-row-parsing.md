# Stage 5 — Row parsing

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module` and `lat.md/provenance-integrity.md#Snapshot integrity`: replay reads exactly the rows in the committed range.

**Source-verified mechanisms.**
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (`:328-350`): `decodeJsonArtifact` → `parsePersistedState` → recompute `sha256HexUtf8(canonicalStringify(state))` vs `state_hash`, throwing `STATE_HASH_MISMATCH` (`:337-342`), then `assertStateInvariants` (`:343-348`). Every snapshot read goes through it (`readSnapshotImpl:376`, `run-store.ts:374,568,599,887`).
- `parseHashedRow` (`:233-248`) verifies each ledger/event row digest; `readLedgerRows`/`readEventRows` order deterministically by `tick, posting_id` and `start_tick, event_id` (`:268-284`).
- Replay paging: `run-store.ts#readSnapshotStates` (`:582-607`) selects `state_json, state_hash` ordered by `id` with `LIMIT/OFFSET`, parsing each row; `listSnapshotsImpl` (`:1085-1134`) exposes metadata-only clocks from v7 columns and throws on incomplete metadata.
- `replay-cursor.ts#buildFullReplayTimeline` (`:225-242`) sorts merged entries by `tick → seq → id` (`:237-241`), which is a total deterministic order.

**What works.** No cursor arithmetic is used to bound replay reads; rows are read in stable order from the authoritative tables, each verified. There is no duplicate-producing join.

**What is broken/missing.** In `nightly` snapshot mode, snapshots are sparse (tick 0, night, boundary — `run-store.ts:1154-1159`) and day logs carry the intra-day record. Replay correctness then depends on day logs, not on `parseSnapshotRow`. There is no agent-facing frame tool to compare two replays, and no runtime probe was run.

**Fix.** Expose a `get_replay_frame` tool returning the frame hash for a tick, derived from `snapshot(run).stateHash` and the deterministic timeline, so the agent can verify no skip/duplicate.

**Evidence class:** source-verified. No runtime probe run.
