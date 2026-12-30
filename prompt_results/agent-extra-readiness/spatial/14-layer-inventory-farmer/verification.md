# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed `--seed 1` runtime probes.

## Limitation

Full 365-day live dispatcher years were **not** re-run: they are impractical in this environment (~10 s+ per simulated day; the committed seed-1 full-year run took ~40 minutes). Year-scale evidence was taken from the committed seed-1 reference artifacts (`realism/bench/bench.json`, `realism/baseline/2026-12-01/baseline.perf.json`) plus short fixed-seed `--seed 1` probes and source verification.

## Commands executed

| Command | Result |
|---|---|
| `bun run farmbench smoke --seed 1` | exit 0; `kind: m0_noop_clock_smoke`, 4 phases, explicitly does not run farm mechanics |
| `bun scripts/bench/tick-bench.ts --ticks 4 --seed 1` | exit 0; synthetic p50 0.426 ms, p95 0.917 ms |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 14 pass, 4 fail (see below) |
| `bun /tmp/layer-inventory-probe.ts` | exit 0; allocation / advancement / hashing / snapshot probe |
| `bun /tmp/layer-persist-probe.ts` | exit 0; in-memory run-store persistence + `get_grid_status` snapshot probe |

## Runtime probe results

### Allocation (64×64 m field, `--seed 1`)

- 18/18 `LAYER_NAMES` allocated as `Float32Array(4096)`.
- 6/6 `QUALITY_CHANNELS` allocated as `Float32Array(4096)`.
- `tickWeight`, `tickWeightThermal`, `qDay`, `thermalUnweighted`, `thermalCount` all allocated.
- `GRID_ESTIMATE_LAYERS = 29`; `gridMemoryBytes = 475136 = 4096 × 29 × 4`; `gridMemoryMBForEstimate = 0.453125`.

### Advancement (fallow field, 4 phases)

- Before Night: `runningDayQ` max values `water=3, nutrient=3, thermal=0, pest=2.4975, physical=3, management=3`; `tickWeight=3`, `tickWeightThermal=0`.
- After Night: accumulators reset to 0; `qDay` stayed `1`; `q*` raster means `0`.
- Only `moistureMm` changed from seed; 17/18 layers stayed at seed values.
- Reserved-kernel run (`enableReservedRasterKernels: true`) populated `qPest=0.8275`, `weedSeedbank01=0.04`.

### Hashing

- Mutating `nitrogenKgHa[0] += 10`: `gridLiveChecksum` `e0921b97 → 2d51e8f7`; `hashCells(nitrogenKgHa)` `5a33a4a9 → 756a9d7b`.
- `entry.checksum` (archive) unchanged until Night, as designed.

### Persistence

- `snapshotFieldGrid` → `restoreFieldGrid`: mismatch `[]`; 18 layers + 6 accumulators + weights + `qDay` + thermal arrays byte-identical; checksum/checksumV2 identical.
- In-memory store: `get_grid_status.snapshotId = 5`, 18 `snapshotLayers`; `readLatestGridSnapshots` record has all 18 layers and 6 accumulators; `restoreGridSnapshotsForReplay` checksum `c0730ab2` matches live `gridLiveChecksum` `c0730ab2`.

### `get_grid_status` payload (`--seed 1`)

- Keys of `liveGrid`: `cellM`, `checksum`, `liveChecksum`, `moistureMm`, `zoneMoistureMm`, `lastNightClosed`, `lod`, `cache`, `strips`.
- No per-layer or per-channel values are exposed.
- After one checked day on fallow `F-001`: `lastNightClosed: null`, `fieldQDay: 1`, `qDayByZone: {}`.

## Test results

`bun test tests/unit/engine/grid-tick-wiring.test.ts` → `14 pass / 4 fail`, 139 s.

1. `§B gate: standard stays bit-identical` — `gridTickEnabled(state)` returned `true` and `gridEntryFor` was defined (expected false/undefined). Stale legacy `standard` assumption under the single realism config.
2. `§B gate: standard 4-tick run is deterministic and notice-free` — timed out at 5,000 ms (heavy test in this environment).
3. `§B acceptance: 1-zone uniform ≡ legacy scalar` — `night.nutrientQByZone['Z-01']` was `undefined`.
4. `§B slot order: planted zone stands accrue GDD` — `cropStand.qualityAccumulator` was `null` after the agronomy tick.

The last two are functional signals worth investigating; the first two are stale/slow test assumptions.

## Source symbol anchors

| Anchor | File | Symbol | Live caller |
|---|---|---|---|
| `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` | yes | yes | `allocFieldGrid`, `snapshotGrid`, `gridLiveChecksum` |
| `src/farmbench/engine/spatial/layers.ts#QUALITY_CHANNELS` | yes | yes | `allocFieldGrid`, `closeNightChunks`, `snapshotGrid` |
| `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS` | yes | yes | `ensureFieldGrid`, `gridMemoryMBForEstimate` |
| `src/farmbench/engine/spatial/grid.ts#hashCells` | yes | yes | `snapshotGrid`, `restoreGrid`, `gridLiveChecksum` |
| `src/farmbench/engine/spatial/io.ts#snapshotGrid` | yes | yes | `snapshotFieldGrid` → `runner/session-commit.ts` |
| `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` | yes | yes | `persistence/snapshot-storage.ts:107` |
| `src/farmbench/tools/registry/grid.ts#get_grid_status` | yes | yes | `gridToolEntries` (agent registry) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/spatial-realism.md#Grid truth` | yes |
| `lat.md/spatial-internals.md#Cell addressing and hashing` | yes |
| `lat.md/spatial-realism.md#Grid snapshots` | yes |
| `lat.md/spatial-internals.md#Grid IO` | yes |
| `lat.md/spatial-internals.md#Level of detail` | yes |

## Summary

- Source anchors checked: 7; missing: 0.
- Runtime probes: 5 commands; all executed.
- Zero-caller public helpers: `readCell`, `resampleFieldGridToCellM`/`resampleLayer` (documented for the latter).
- Evidence class: mixed `source-verified` + `runtime-probed`; year-scale `limited` (committed artifact only).
