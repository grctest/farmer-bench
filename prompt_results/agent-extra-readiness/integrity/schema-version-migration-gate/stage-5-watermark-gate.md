# Stage 5 - Watermark gate

Confirm the v5 watermark gate is crossed only after migration; can a legacy row bypass the `>= 5` check?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `readWatermarks`, `persistLedgerAndEvents` |
| Reachable | Yes | source-verified | append paths |
| Executed | Yes | source-verified | per append |
| Effective | Partial | source-verified | check lives in append, not row parse |
| Observable/recoverable | Partial | source-verified | null hash is silently accepted |

## Stage trace

- Tool/schema: ledger/event append and snapshot parse.
- Registration/availability: internal persistence.
- Handler: `const hasWatermarks = readSchemaVersion(db) >= 5` (`snapshot-storage.ts:149`); `hasRowHashes = ... >= 10` (`163`).
- Engine mutation: none.
- Scheduler/Night caller: commit path.
- Persisted state/invariants: `parseSnapshotRow` (`328-350`) accepts `state_hash` null and only verifies when non-null.
- Observation/alert: no alert when the hash is absent.
- Source symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`, `#readWatermarks`.
- Evidence class: source-verified.

## Assessment

On the public path a pre-v5 store is migrated at open, so rows carry backfilled hashes before reads. But the `>= 5` test is not applied where a row is parsed: a null hash is accepted as "genuinely old". A caller holding a raw `Database` (or any future entry point that skips `openRunStore`) can therefore read unverified pre-v5 rows. See FB11-M1.
