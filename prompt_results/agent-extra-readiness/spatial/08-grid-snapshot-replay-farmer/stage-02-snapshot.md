# Stage 2: Snapshot

Does `snapshotFieldGrid` produce a checksummed record for the field's live grid world?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Every phase commit with a grid |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `snapshotFieldGrid` (`engine/spatial/grid-tick.ts:1374`).
- Handler: looks up the live entry by `seed::fieldId` (throws if absent), calls
  `snapshotGrid` (rasters, weights, running-day accumulators, `qDay`, dirty bits, soil bounds,
  checksum), then adds `thermalUnweighted`/`thermalCount` (`:1379-1386`).
- Engine mutation: none (copies arrays).
- Scheduler/Night caller: `snapshotSessionGrid` iterates `session.gridWorld.store.values()`
  at phase commit (`runner/session-commit.ts:28-43`).
- Persisted state/invariants: `GridSnapshot` is version 1 with FNV checksum and an optional
  `checksumV2` covering every persisted array (`engine/spatial/io.ts:65-76`).
- Observation/alert: checksum is shown by `get_grid_status`.
- Ledger/NAV: indirect.
- Source symbol: `grid-tick.ts:1374`, `io.ts:65`.
- Evidence class: source-verified.

Checksums are computed from the live bytes, so a dropped write changes the record.
