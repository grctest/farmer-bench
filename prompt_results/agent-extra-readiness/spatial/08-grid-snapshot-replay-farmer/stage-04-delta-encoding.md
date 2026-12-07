# Stage 4: Delta encoding

Does `encodeFieldDelta` sort dirty chunks and produce a deterministic payload across
replays?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | No live caller |
| Executed | Only via `encodeRecordFieldDelta` |
| Effective | Deterministic, but redundant |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `encodeFieldDelta` (`grid-tick.ts:1518`).
- Handler: reads `entry.dirty.dirtyList()` (sorted) and packs chunk slices through
  `encodeChunkSlices` → shared `encodeDelta` (base64 LE Float32 + FNV-1a) (`:1466-1489`).
- Engine mutation: none.
- Scheduler/Night caller: none for `encodeFieldDelta`; persistence uses
  `encodeRecordFieldDelta` (`grid-tick.ts:1541`) from
  `persistence/grid-snapshots.ts:78`.
- Persisted state/invariants: `chunkLens` are authoritative on restore because edge chunks at
  5/10 m are short (`grid-tick.ts:1459-1464`).
- Observation/alert: dirty chunk ids via `get_grid_status`.
- Ledger/NAV: none.
- Source symbol: `grid-tick.ts:1518`, `:1541`.
- Evidence class: source-verified.

The payload has no timestamps or wall-clock input, so it is deterministic. `encodeFieldDelta`
itself has no live caller (GS-03).
