# Stage 7 — Round-trip

Restore from the delta; does the coarsened grid replay bit-identically to the pre-delay state?

**Verdict: Functional.** `decodeFieldDelta` overlays only the recorded dirty-chunk slices onto a
copy of the base and verifies the checksum first; clean chunks are preserved by reference, so
the restored raster is bit-identical to pre-delay state for every dirty chunk.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `decodeDelta` (`snapshot-delta.ts:94`), `decodeFieldDelta` (`grid-tick.ts:1569`). |
| Reachable | Live on replay/restore: `persistence/grid-snapshots.ts:246` and CLI replay
  (`cli/commands/replay.ts`). |
| Executed | On session restore / replay. |
| Effective | Checksum mismatch throws (`snapshot-delta.ts:109-110`); chunk geometry is
  re-validated against `chunkCellRange` (`grid-tick.ts:1591-1594`). |
| Observable | `gridLiveChecksum` can be compared across sessions (`grid-tick.ts:250-271`). |
| Settled | Restored into the run world (`restoreFieldGrid`, `grid-tick.ts:1397`). |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** replay CLI / run store.
- **Registration/availability:** run-store restore path.
- **Handler:** `decodeFieldDelta` → `decodeDelta`.
- **Engine mutation:** writes restored rasters into a fresh `FieldGrid` via `restoreGrid`
  (`io.ts`), then `restoreFieldGrid`.
- **Scheduler/Night caller:** session restore before ticks (`dispatcher.ts:399-428`).
- **Persisted state/invariants:** checksum verified; base array not mutated
  (`snapshot-delta.ts:99`).
- **Observation/alert:** replay reports live checksum.
- **Ledger/NAV:** indirect (restored quality).
- **Source symbols:** `snapshot-delta.ts#decodeDelta`, `grid-tick.ts#decodeFieldDelta`.
- **Evidence class:** source-verified.

Bit-identity holds because `encodeChunkSlices` and `decodeFieldDelta` walk the same
`cellsOfChunk` order and the same `chunkLens`; `decodeDelta` reconstructs the packed vector
exactly (Float32 values are copied, not recomputed).
