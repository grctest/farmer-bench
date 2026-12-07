# Stage 6 — Delta determinism

Drive `encodeDelta`; are bytes sorted and checksummed so coarsened deltas cannot drift between
runs?

**Verdict: Functional.** Encoding is deterministic: sorted chunk ids, little-endian Float32
payload, base64, FNV-1a checksum, no timestamps or wall-clock.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `encodeDelta`, `GridDelta` (`snapshot-delta.ts:10-17, 48-91`). |
| Reachable | Live through `encodeChunkSlices` (`grid-tick.ts:1486-1488`) →
  `encodeRecordFieldDelta` (`grid-tick.ts:1541`) → `persistGridSnapshots`
  (`persistence/grid-snapshots.ts:40-83`). |
| Executed | On every persisted phase snapshot with a grid world (`session-commit.ts:32-38`,
  `snapshot-storage.ts:104`). |
| Effective | `[...dirtyChunks].sort(...)` before packing (`snapshot-delta.ts:53-55`). |
| Observable | `delta.checksum` surfaced via `get_grid_status.snapshotLayers[].deltaChecksum`
  (`registry/grid.ts:178-185, 237-239`). |
| Settled | Serialized into `grid_snapshot` rows with a canonical JSON hash
  (`grid-snapshots.ts:52-64`). |
| Repeatable | Pure function of inputs. |

## Stage trace

- **Tool/schema:** `get_grid_status` snapshot layer view.
- **Registration/availability:** observe domain.
- **Handler:** `encodeRecordFieldDelta` → `encodeGridChunkDelta` → `encodeChunkSlices` →
  `encodeDelta`.
- **Engine mutation:** none (serialization).
- **Scheduler/Night caller:** phase snapshot commit.
- **Persisted state/invariants:** `record_hash = sha256(canonicalStringify(persisted))`
  verified on read (`grid-snapshots.ts:106-111`).
- **Observation/alert:** delta checksum per field/layer.
- **Ledger/NAV:** none.
- **Source symbols:** `snapshot-delta.ts#encodeDelta`, `grid-tick.ts#encodeRecordFieldDelta`,
  `persistence/grid-snapshots.ts#persistGridSnapshots`.
- **Evidence class:** source-verified + committed-artifact (persistence format).

Note: the live path encodes a *packed* vector of dirty chunk slices as one logical chunk
(`encodeChunkSlices`), because the 2-D grid's edge chunks are short at 5/10 m; the explicit
`chunkLens` are authoritative on restore (`grid-tick.ts:1459-1488`).
