# Findings and fixes — layer-inventory farmer

Severity ordered. Every finding has a source-verified chain and/or a recorded runtime probe. Probes were run with Node 26 native TS loading from `/tmp/opencode/fb-probe-spatial.mjs`; `bun` is absent from PATH so the prescribed `bun run farmbench smoke --seed 1` / `bun test` / `bun scripts/bench/tick-bench.ts` probes could **not** be executed (see blocker at end).

## F-14-01 (HIGH) — most declared layers are never advanced or read

**Claim under audit:** `lat.md/spatial-realism.md#Grid truth` says rasters "hold per-cell layers advanced on a fixed grid cadence in dirty chunks" and names 18 layers; `lat.md/spatial-internals.md#Cell kernels` says the kernels advance water/nutrient/quality.

**Source-verified chain:** `allocFieldGrid` (`src/farmbench/engine/spatial/layers.ts:97-129`) allocates all 18 names from `LAYER_NAMES` (`:36-55`). The only live per-cell writer is `updateDirtyChunks` (`src/farmbench/engine/spatial/grid-tick.ts:519-669`), called from `applyGridTickToState` (`:930-946`). It writes `moistureMm` (`:591`), reads N/P/K via `nutrientCellTick` (`:599-615`), reads `compaction01` as a modifier (`:589`), and accumulates the six `runningDayQ` channels plus weights (`:642-662`). `closeNightChunks` (`:677-800`) closes `qDay` from those accumulators, never from the `qWater…qManagement` layer rasters. Repo-wide grep over `src/farmbench/engine/**/*.ts` finds **zero** live reads/writes of `organicMatterPct`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01`, or `qWater/qNutrient/qThermal/qPest/qPhysical/qManagement` outside allocation (`layers.ts:109-117`), hashing (`hashCells` layer map), and snapshot/restore (`io.ts:47-52,102-118`). `ph` appears only in the allocation fill. `sprayDepositCell` is explicitly advisory-only in `lat.md/spatial-internals.md#Cell kernels`.

**Runtime-probed:** a freshly allocated grid has `qWater` all zeros (`qWaterAllZero:true`); changing `phosphorusKgHa[7]` flips `hashCells` (`4aa19dc5`→`df893379`), proving the hash is live while the q-channel rasters are not.

**Agent impact:** 13 of 18 declared layer rasters sit at seed values for all 1,460 ticks; the "full layer inventory" is a storage/hash/persistence inventory, not a simulated one. An agent cannot make a decision from most of it.

**Fix:** either (a) wire `ph`, OM, emergence, GDD, spray deposit, weed seedbank, damage and the six `q*` layers into `updateDirtyChunks`/`closeNightChunks` (e.g. write closed `qDay` per channel into `layers.qWater…` at Night), or (b) remove unadvanced names from `LAYER_NAMES` and document them as reserved. Add a unit test asserting every `LAYER_NAMES` entry changes at least once over 4 seeded phases.

## F-14-02 (HIGH) — persisted replay zeroes clean chunks

**Source-verified chain:** `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:35-64`) stores the full raster in `record.layers` plus per-layer dirty-chunk deltas from `encodeRecordFieldDelta` (`grid-tick.ts:1217-1245`). `restoreGridSnapshotsForReplay` (`:163-187`) first restores the full raster via `restoreFieldGrid` (`:174`), then for every delta calls `decodeFieldDelta(new Float32Array(entry.field.grid.cells), …)` (`:177-180`) — a **zero base** — and overwrites the entire restored layer with `.set(data)` (`:182`). `decodeFieldDelta` (`grid-tick.ts:1248-1279`) copies the base and overlays only dirty chunks, so clean chunks become 0. `grid-tick.ts:1214-1215` states base rasters are retained "only for clean chunks", confirming the intended semantics.

**Runtime-probed:** 1000×1000 m / 10 m grid (4 chunks), all `phosphorusKgHa = 77`, only chunk 0 dirty. `decodeFieldDelta` with a zero base returns `0` at clean cell 64; with the full raster as base returns `77`. After a real `persistGridSnapshots` → `readLatestGridSnapshots` → `restoreGridSnapshotsForReplay` cycle, `gridEntryFor(...).field.layers.phosphorusKgHa[64] === 0` while the committed snapshot held `77`. All 18 layer deltas were written and the record hash verified — the loss is in replay, not storage.

**Fix:** pass the restored raster as the base: `decodeFieldDelta(entry.field.layers[delta.layer], entry.field.grid, delta)` (the function already guarantees base immutability), or skip the overlay entirely when `delta.gridChunks` is empty. Add a round-trip test with a deliberately clean chunk and assert numeric equality for every cell.

## F-14-03 (MEDIUM) — `get_grid_status` exposes a stale checksum, no layer values, and lives in a different file than cited

**Source-verified chain:** the audit prompt cites `src/farmbench/tools/registry/observability.ts#get_grid_status`; the tool is actually `gridToolEntries` in `src/farmbench/tools/registry/grid.ts:78-184` (registered at `tools/registry.ts:43,126`). It returns geometry, work orders, `dirtyZones`, `liveGrid` and per-layer `snapshotLayers` (`:143-168`). `liveGridSummary` (`grid.ts:36-72`) returns `checksum: entry.checksum` — the value refreshed only at Night close (`grid-tick.ts:870`) or allocation (`:419`) — plus moisture means; M/A/E ticks deliberately do **not** refresh it (`grid-tick.ts:947-950`). No per-layer/channel values are returned.

**Runtime-probed:** after `phosphorusKgHa[64] += 5`, `entry.checksum` stayed `2b0de751` while `gridLiveChecksum(world)` changed to `d8475a98`.

**Fix:** expose `gridLiveChecksum(world)` alongside `entry.checksum` in `liveGridSummary`, and add a paginated `layers` view (layer name → sampled values per dirty chunk). Update the stale citations in `lat.md` if the doc names `observability.ts`.

## F-14-04 (MEDIUM) — checksum covers 18 layers but not the six accumulators/weights/dirty bits

**Source-verified chain:** every `hashCells` call site (`grid.ts:291`, `io.ts:72,123`, `grid-tick.ts:220,419,452`) passes `LAYER_NAMES.map(name => layers[name])`. `runningDayQ`, `tickWeight`, `tickWeightThermal`, `qDay`, dirty bits and the thermal-fallback arrays (`grid-tick.ts:141-142`) are persisted (`io.ts:50-68`, `:1053-1059`) but excluded from the digest. A corruption in any of those is detected only by structure/length checks in `restoreGrid` (`:102-120`), not by hash mismatch.

**Fix:** extend `hashCells` input (or add a second digest) to cover `runningDayQ`, weights, `qDay` and dirty bits; bump the snapshot `version` or add `checksumV2` so old records still load.

## F-14-05 (LOW) — LOD estimate divergence is with the bench, not with allocation

`GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3` (`grid-tick.ts:120-121`) = **27**, exactly matching allocation (18 layers + 6 `runningDayQ` + `tickWeight`, `tickWeightThermal`, `qDay`). The documented divergence is the bench's 12-layer estimate (`scripts/bench/parallel-bench.ts:363`) vs 27 — **runtime-probed**: `GRID_ESTIMATE_LAYERS 27`, `alloc.allLayersFloat32 true`, `runningDayQ` six arrays of 1,024 cells. No fix required; only clarify the comment at `grid-tick.ts:117-118`.

## Blocker / non-finding

`bun` is not installed in this environment (`bun: command not found`). `bun run farmbench smoke --seed 1`, `bun test tests/unit/engine/grid-tick-wiring.test.ts` and `bun scripts/bench/tick-bench.ts` were **not run**. Importing runner modules under Node fails with `ERR_UNSUPPORTED_ESM_URL_SCHEME` for `bun:` specifiers, so no 365-day dispatcher probe is claimed. All "seed 1" statements here are **source-verified intent**, and numeric results shown are from the Node probes listed above.
