# Stage 5: SQLite commit

Find the live caller of `persistGridSnapshots`: does a real `endPhase` commit write grid rows,
not just a unit test?

| Gate | Status |
| --- | --- |
| Exposed | Internal |
| Reachable | Yes |
| Executed | Every persisted phase |
| Effective | Yes |
| Observable | Yes (`grid_snapshot` rows) |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: persistence function.
- Registration/availability: `persistGridSnapshots`
  (`persistence/grid-snapshots.ts:40`).
- Handler: inserts `(snapshot_id, run_id, field_id, seed, record_json, record_hash)` rows in a
  prepared statement, finalizing in `finally` (`:46-68`).
- Engine mutation: writes SQLite rows.
- Scheduler/Night caller: `commitSessionPhase` → `session.persistence.store.commitPhase(...,
  () => snapshotSessionGrid(session))` (`runner/session-commit.ts:94-103`); `commitPhase` →
  `writeSnapshotImpl` → `persistGridSnapshots` (`persistence/snapshot-storage.ts:103-105`);
  `commitSessionPhase` is called from `runner/phase-advance.ts:162` and `:204`.
- Persisted state/invariants: `record_hash` is `sha256` of the canonical JSON; retention prunes
  grid rows with their snapshot (`snapshot-storage.ts:53-54`).
- Observation/alert: `get_grid_status` reads them.
- Ledger/NAV: the snapshot also persists state and ledger.
- Source symbol: `snapshot-storage.ts:104`, `session-commit.ts:94`.
- Evidence class: source-verified.

This is a real endPhase path, not a test-only call. What is written is base rasters plus
deltas (GS-01).
