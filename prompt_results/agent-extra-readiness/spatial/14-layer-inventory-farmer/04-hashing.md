# Stage 4 — Hashing

**Question:** change one non-moisture layer; does the cell checksum change? Does the
checksum cover the full layer list when grid-tick commits a night?

## Contract (docs)

- `lat.md/spatial-internals.md#Cell addressing and hashing` (lines 21–23):
  `hashCells` folds chunk-ordered cells into a parity digest with a hoisted `DataView`,
  FNV-1a over little-endian Float32 bits, byte-identical to the per-cell form.
- `lat.md/spatial-realism.md#Grid truth` (line 23): `gridLiveChecksum` hashes live bytes
  (not the cached nightly checksum) "so a dropped zone write shows up immediately".
- `lat.md/spatial-realism.md#Grid snapshots` (line 43): archive checksum is refreshed at
  Night; `GridSnapshot` checksum is a FNV digest over the rasters with a `checksumV2` that
  restore requires.

## What works (source-verified)

`src/farmbench/engine/spatial/grid.ts#hashCells` (283–343) takes an arbitrary
`ReadonlyArray<Float32Array>` and hashes every supplied layer for every visited cell in
sorted-chunk order. Coverage is therefore determined by the caller's array list:

| Caller | Layers hashed | Live-caller chain |
|---|---|---|
| `grid-tick.ts#ensureFieldGrid:778–781` | all 18 `LAYER_NAMES` | `applyGridTickToState` → `ensureFieldGrid` |
| `grid-tick.ts#refreshChecksum:813–820` | all 18 `LAYER_NAMES` | Night branch `grid-tick.ts:1732` when `closed > 0` |
| `grid-tick.ts#gridLiveChecksum:295–319` | 18 layers + 2 weights + 6 `runningDayQ` + `qDay` | `get_grid_status` (`grid.ts:101`), replay (`grid-snapshots.ts:262`) |
| `grid-tick.ts#shardParityNoticeForEntry:1522` | all 18 `LAYER_NAMES` | `applyGridTickToState:1632` when parity opt-in |
| `io.ts#snapshotGrid:110–113`, `io.ts#restoreGrid:183–189` | all 18 `LAYER_NAMES` | snapshot/restore path |

- **Non-moisture mutation is observable in the hash.** The only live engine writer of a
  non-moisture layer in a default run is queue-then-drain of zone-commit N/P/K/pH/OM/
  spray deltas: `crop-zone-commit.ts:1590,1599` → `grid-tick.ts#queueZoneCommitDelta:444`
  → `drainZoneCommitDeltas:470` → `applyZoneCommitDeltas:511` (writes
  `layers.nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa`/`ph`/`organicMatterPct`/
  `sprayDeposit` at 546–585). Those layers are in every `LAYER_NAMES.map(...)` hash list,
  so both `gridLiveChecksum` (immediately) and the archive `entry.checksum` (at the next
  Night `refreshChecksum`) move.
- `gridLiveChecksum` covers non-raster bytes too (weights, six channels, `qDay`), so an
  accumulator drift changes it even when rasters do not.

## What is broken or missing

- **F4-style nuance (now mitigated):** `entry.checksum` is a *last-closed/archive* value.
  `applyGridTickToState` deliberately does not refresh it on M/A/E ticks
  (`grid-tick.ts:1832–1835`); `refreshChecksum` runs at Night only when `closed > 0`
  (1732). The tool now publishes both `checksum` and `liveChecksum`
  (`grid.ts:100–101`), so the distinction is visible to an agent, but the field named
  `checksum` in `get_grid_status` is not the live digest. This is documented in code, not
  a hash-coverage defect; keep it labelled correctly in any new layer block.
- `get_grid_status` exposes `deltaChecksum` per layer from the persisted wire record
  (`grid.ts:178–184`), but only for layers present in `snapshotLayers`; it does not expose
  per-cell checksums, so "change one non-moisture layer and watch the cell checksum" is
  only verifiable through the whole-world `liveChecksum` scalar, not a per-cell value.

## How to fix

No change to `hashCells` or its caller lists. Optional: in `liveGridSummary`, label the two
fields explicitly (`archiveChecksum` / `liveChecksum`) and add a per-layer `deltaChecksum`
to the paged layer block proposed in H1, so an agent can attribute a checksum move to a
named layer without a test harness.

## Evidence

source-verified by the caller table above; no fixed-seed dispatcher probe was run
(operator constraint). Note: `bun scripts/bench/tick-bench.ts` was named as a probe but
was not executed.
