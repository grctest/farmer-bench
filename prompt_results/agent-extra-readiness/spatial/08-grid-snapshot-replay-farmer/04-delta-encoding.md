# 4 — Delta encoding

Dirty-chunk deltas are deterministic and checksummed; the persisted wire format is `grid-chunk-delta-v1`, but one named helper is bench-only.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` flags a chunk on exact Float32 inequality (no epsilon) and returns ascending ids; `#encodeDelta:48-91` sorts ids again, packs little-endian Float32 bytes, base64-encodes them, and attaches an FNV-1a checksum; `#decodeDelta:94-124` verifies the checksum before overlaying onto a copy of the base.
- `[PROBE]` With two changed cells: `dirty = [0,6]`, checksum `23441a3e`, `deterministicAcrossOrder:true` (reversing input ids produced an identical payload/checksum), `roundTrip:true`, `baseUnchanged:true`.
- `[SOURCE]` Live persisted deltas use the grid-tick variant: `grid-tick.ts#encodeRecordFieldDelta:1217-1245` → `persistence/grid-snapshots.ts:66-78` (layers sorted by name) → `GridChunkDelta` with explicit `chunkLens` so short 5/10 m edge chunks restore correctly via `#decodeFieldDelta:1248-1279` (called at `grid-snapshots.ts:177-182`). `grid-tick.ts#encodeFieldDelta:1186-1210` and `computeDirtyChunks` have no production callers (bench-only).
- `[PROBE]` After a real commit, `getGridStatus` reported 18 layer rows with dirty chunk ids — the persisted delta format is exercised, not merely asserted in tests.

**Works:** deterministic, checksummed, sorted, base-untouched deltas on a live persisted path. **Broken for an agent:** no tool returns delta payloads/checksums to compare across replays. **Fix:** give `encodeFieldDelta` a live caller (session commit) or remove it; expose per-layer delta checksums through `get_grid_status` for agent-side fidelity checks.
