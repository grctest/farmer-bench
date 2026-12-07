# Stage 6: Persisted read

Does `readLatestGridSnapshots` read the newest snapshot, verify hashes and order by field?

| Gate | Status |
| --- | --- |
| Exposed | Internal |
| Reachable | Yes |
| Executed | On replay/inspection |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: persistence function.
- Registration/availability: `readLatestGridSnapshots`
  (`persistence/grid-snapshots.ts:86`); also exposed through the run store
  (`persistence/run-store.ts:588`).
- Handler: `latestGridSnapshotId` selects `id FROM state_snapshot WHERE run_id = ? ORDER BY id
  DESC LIMIT 1` (`:117-130`); the read selects `seed, record_json, record_hash ... ORDER BY
  field_id` (`:92-94`); it decodes each row and throws `PersistedDataError` if
  `sha256(canonicalStringify(persisted)) !== record_hash` (`:101-113`).
- Engine mutation: none.
- Scheduler/Night caller: `cli/commands/replay.ts:214`, `:355`; `get_grid_status`.
- Persisted state/invariants: hash re-verified on every read.
- Observation/alert: `get_grid_status`.
- Ledger/NAV: none.
- Source symbol: `grid-snapshots.ts:86`, `:106`.
- Evidence class: source-verified.

Newest-snapshot binding, hash verification and field ordering are all present.
