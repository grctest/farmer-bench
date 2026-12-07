# Stage 3: In-memory round-trip

Does `restoreFieldGrid` restore byte-identical rasters and reject a tampered checksum?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | On replay/session restore |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `restoreFieldGrid` (`engine/spatial/grid-tick.ts:1397`).
- Handler: `restoreGrid(snapshot)` validates version/lengths and throws `RangeError` on a
  checksum mismatch (`io.ts:75` in the docs; `restoreGrid` in `engine/spatial/io.ts`), then
  rebuilds thermal arrays, dirty bits and the entry (`grid-tick.ts:1402-1435`).
- Engine mutation: installs the entry into the world store (`:1434`).
- Scheduler/Night caller: `createSession` restores persisted records
  (`runner/dispatcher.ts:399-402`).
- Persisted state/invariants: reuses existing LOD warning flags and `lastNightClosed`
  (`grid-tick.ts:1425-1427`).
- Observation/alert: `get_grid_status` can compare restored vs live checksum.
- Ledger/NAV: indirect.
- Source symbol: `grid-tick.ts:1397`.
- Evidence class: source-verified.

A tampered checksum throws rather than loading silently.
