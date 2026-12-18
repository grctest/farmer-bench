# Stage 5 — Persistence

**Question:** take a snapshot; are all layers and channels written and restored
byte-for-byte?

## Contract (docs)

- `lat.md/spatial-internals.md#Grid IO` (lines 73–79): `GridSnapshot` is a v1 record with
  every `LAYER_NAMES` raster, `tickWeight`, `tickWeightThermal`, six `runningDayQ`
  accumulators, `qDay`, dirty bits, FNV checksum and `checksumV2`; `restoreGrid` rejects
  non-v1, requires `checksumV2`, validates lengths and throws on either checksum mismatch.
- `lat.md/persistence-formats.md#Grid snapshots` (lines 49–57):
  `persistGridSnapshots` writes records bound to a snapshot id in `grid-chunk-delta-v1`
  wire form; `readLatestGridSnapshots` verifies `record_hash`;
  `restoreGridSnapshotsForReplay` rebuilds via `restoreFieldGrid` + `decodeFieldDelta` and
  returns `gridLiveChecksum`.

## What works (source-verified)

`src/farmbench/engine/spatial/io.ts`:

- `snapshotGrid` (80–119) copies all 18 rasters (`for name of LAYER_NAMES`, 85–87), all six
  accumulators (89–91), both weights, `qDay`, dirty bits, soil scalars; computes the FNV
  checksum with `hashCells` over all 18 layers and `checksumV2` with
  `gridSnapshotChecksumV2` (64–77) folding *every* persisted array including dirty bits.
- `restoreGrid` (122–191) requires `version === 1` (126) and `checksumV2` (128–133),
  reallocates with `allocFieldGrid`, validates each of the 18 layer lengths (153–159),
  both weights (160–167), six channels (168–176), `qDay` (177–180), restores dirty bits,
  and throws if the recomputed raster checksum or `checksumV2` differs (183–189).
- `grid-tick.ts#snapshotFieldGrid:1967–1981` extends the record with thermal
  unweighted/count arrays and `lastNightClosed`; `restoreFieldGrid:1988–2033` restores
  them and reuses LOD warning flags.

`src/farmbench/persistence/grid-snapshots.ts`:

- `persistGridSnapshots` (40–69) stores the canonical full record plus its `record_hash`
  in `grid_snapshot`; `encodeAllLayerDeltas` (71–83) iterates
  `Object.keys(record.layers).sort()` — i.e. every layer name, not moisture alone — via
  `encodeRecordFieldDelta` (`grid-tick.ts:2135`).
- `readLatestGridSnapshots` (86–114) verifies `sha256HexUtf8(canonicalStringify(record))`
  against the stored digest and fails closed with `PersistedDataError`.
- `restoreGridSnapshotsForReplay` (228–267) restores the full record via
  `restoreFieldGrid`, overlays each delta via `decodeFieldDelta`, re-verifies `checksumV2`
  through `assertRestoredGridChecksum` (163–202), and returns `gridLiveChecksum(world)`.
  **Live caller:** `src/farmbench/cli/commands/replay.ts#runReplay:356`.
- `getGridStatus = gridSnapshotStatus` (161) is called by `get_grid_status`
  (`tools/registry/grid.ts:172`) for observability.

**Verdict: byte-for-byte round-trip of all 18 layers + 6 channels + 3 weight/quality
arrays + dirty bits is source-verified and integrity-checked.**

## What is broken or missing

- **L4 (Low).** The format is strictly v1: `restoreGrid:126` rejects any other version and
  `:153–159` requires every current `LAYER_NAMES` entry. There is no layer map or neutral
  default for a missing layer, so adding/removing a layer invalidates all prior records.
- **L1 (Low, observability).** No tool exposes a layer-by-layer restore receipt: an agent
  cannot see "restored N of M layers" or per-layer values after a replay; `snapshotLayers`
  in `get_grid_status` reports dirty chunk ids and a delta checksum only.

## How to fix

- L4: introduce `version: 2` with a stored `layerNames` list; on restore, default an
  absent layer to a neutral value and record the defaulting in a parity note, while
  keeping the v1 path for legacy records. Since adding a layer also changes the hash
  caller lists, update `LAYER_NAMES.map(...)` everywhere via a single helper.
- L1: surface `gridSnapshotDeltaStats` (`grid-snapshots.ts:210–221`) and
  `verifiedChecksums` per field in a new read tool or in `get_grid_status` when a store is
  attached.

## Evidence

source-verified caller chains; no snapshot round-trip was executed at runtime.
