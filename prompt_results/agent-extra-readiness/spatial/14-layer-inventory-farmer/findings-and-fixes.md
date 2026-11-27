# Findings and fixes — layer-inventory farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and captured verbatim under `/tmp/opencode/probe-spatial-14/`.

---

## F1 — Critical: `ensureFieldGrid` reallocates the grid every tick at coarsened cellM, destroying advancement

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:299-318` — line 302–303 computes `estCellsFor(cellM) = floor(base1mCells / (cellM*cellM))`, but `src/farmbench/engine/spatial/grid.ts#createGridRef:63-78` allocates `ceil(widthM/cellM) * ceil(lengthM/cellM)` cells. For F-001 (200×809 m) at 10 m: 1618 estimate vs 1620 actual. The reuse guard at lines 312–318 therefore always fails and line 319 re-allocates.

**Live-caller chain:** `src/farmbench/engine/agronomy.ts#createAgronomySystem().run:1271-1277` → `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:693` → `ensureFieldGrid`; reached from `src/farmbench/engine/tick.ts#runTick` ← `src/farmbench/engine/facade.ts#endPhase` ← `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:105` ← `src/farmbench/runner/dispatcher.ts#invokeTool` (`end_phase`) and from `scripts/bench/tick-bench.ts:144`.

**`--seed 1` probe:** `probe3.ts#identity-cellM10` — `estimateFormulaCells: 1618`, `actualCells: 1620`, `mismatch: true`, `distinctEntryObjects: 12` over 12 ticks, `lastNightClosed: null` on M/A/E ticks, `qDay0: 0` after Night close. Contrast `probe3.ts#identity-cellM1`: `mismatch: false`, `distinctEntryObjects: 1`, `lastNightClosed` advancing day 1/2/3, `qDay0: 1`.

**Impact:** Every LOD-downgraded run (5 m / 10 m, including any run that trips the documented downgrade ladder) re-seeds rasters from scalar soil every tick; per-cell accumulators, dirty bits, LOD warning state, thermal fallback history, `qDay` and `lastNightClosed` are wiped. Quality channels never accumulate across a day, `q_day` collapses to 0 (zero-unweighted-sample fallback), and snapshot/delta/replay describe a per-tick reseed rather than a simulation. This defeats the entire layer-inventory guarantee under the exact coarsening the docs advertise.

**Fix:** Replace `estCellsFor` with the authoritative geometry: `const expected = createGridRef(input.fieldId, input.widthM, input.lengthM, decision.cellM)` and require `existing.field.grid.cells === expected.cells` **and** matching `widthM/lengthM/cellM/fieldId` in the reuse guard. Add a regression test for a 200×809 m field at cellM 10 asserting one entry object and one moisture buffer across 12 ticks, and `qDay` parity between cellM 1 and 10.

---

## F2 — Critical: checksum hashes six dead buffers and omits every live quality array

**File/symbol:** `src/farmbench/engine/spatial/grid.ts#hashCells:274-314` is called with only `LAYER_NAMES.map(...)` at `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:329-332`, `#refreshChecksum:361-368` and `src/farmbench/engine/spatial/io.ts#snapshotGrid:71-74`, `#restoreGrid:122-125`. `LAYER_NAMES:49-54` includes `qWater…qManagement`, which have **no writer in `src/`** (repo-wide grep). The live data — `FieldGrid.runningDayQ` (6 arrays), `tickWeight`, `tickWeightThermal`, `qDay` (`layers.ts:87-91`) and the entry-local `thermalUnweighted`/`thermalCount` (`grid-tick.ts:139-140`) — is never mixed into the digest.

**Live-caller chain:** `hashCells` ← `refreshChecksum` ← `applyGridTickToState:736` (Night close) ← `createAgronomySystem().run` ← `runTick`/`endPhase`; and `hashCells` ← `snapshotGrid` ← `snapshotFieldGrid:921` ← `snapshotSessionGrid:28` ← `commitSessionPhase:79` ← `RunStore.commitPhase` → `writeSnapshotImpl:96` → `persistGridSnapshots`; `hashCells` ← `restoreGrid` ← `restoreFieldGrid:942` ← `createSession:384`.

**`--seed 1` probe:** `probe2.ts#checksum-scope` — source checksum `9279cd5e`; `tamper layer moistureMm` → `rejected: true` (`grid snapshot checksum mismatch`); `tamper runningDayQ.water`, `tamper qDay`, `tamper tickWeight`, `tamper thermalUnweighted` → all `rejected: false`. `probe.ts#snapshot-tamper` confirms a `phosphorusKgHa` tamper *is* rejected. `probe2.ts#year-planted-layers` shows all six `q*` buffers at 0 after 1460 ticks.

**Impact:** The documented "archive checksum over all rasters" (`grid-tick.ts:33-36`, `lat.md/spatial-internals.md#Cell addressing and hashing:13-17`) is untrue: one third of the hashed arrays are permanently zero while the six live quality channels, `qDay` and the weights are unprotected. A tampered or drifted quality channel passes the restore integrity gate, so realism replay cannot be trusted for the very channels this audit targets.

**Fix:** Hash the live ordered set at all four call sites: `LAYER_NAMES` buffers, then `QUALITY_CHANNELS.map(c => field.runningDayQ[c])`, then `tickWeight`, `tickWeightThermal`, `qDay`, `thermalUnweighted`, `thermalCount`. Bump `GridSnapshot.version` from 1 to 2 so old records fail closed, and add a `checksumCovers: string[]` field surfaced by `get_grid_status`. Add seed-1 tamper tests for each newly covered array.

---

## F3 — High: four of six quality channels are hardcoded neutral and `q_day` has no consumer

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:497-505` passes `waterQuality: 1`, `thermalQuality: 1`, `pestQuality: 1`, `managementQuality: 1` to `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:239-260`; only `nutrientQuality` (from `nutrientCellTick`) and `physicalQuality` (hail) vary. The resulting `qDay` (`grid-tick.ts:625`) and `qDayByZone`/`fieldQDay` (652–663) are exposed only through `grid-tick.ts#lastGridTickStats:166`, whose callers are tests only (grep: `grid-tick-wiring.test.ts`, `realism-materialization.test.ts`); no production code reads `.qDay` or `qDayByZone` to settle crops or price lots.

**Live-caller chain:** `accumulateQualityTick` ← `updateDirtyChunks` ← `applyGridTickToState` ← `createAgronomySystem().run` ← `runTick`/`endPhase`; output `$qDay$` → `closeNightChunks` → `lastStats` → **no production caller** (dead end). Contrast `DEFAULT_SENSITIVITIES` (`kernels.ts:305-312`) assigning 0.25/0.20/0.15/0.10 weight to the four pinned channels.

**`--seed 1` probe:** `probe2.ts#year-planted-samples` — at ticks 365/730/1095: `water {min:1,max:1}`, `pest {min:1,max:1}`, `physical {min:1,max:1}`, `management {min:1,max:1}`; `nutrient {min:0.3,max:0.3}`; `thermal` varies (1.36→3.22); `qDay {min:1,max:1,mean:1}` at every sample.

**Impact:** The docs' "all running-day quality channels and weights per cell" (`lat.md/spatial-internals.md#Cell kernels:9-11`) is only arithmetically true: four channels carry literal 1s, and even the two that vary produce a `q_day` that cannot change crop grade, NAV, or any decision. This is the advisory-only seam the prompt flags as a finding rather than a pass.

**Fix:** Derive the four channel inputs from live state (water sufficiency from `waterCellTick`, thermal from the per-cell temperature/GDD profile, pest from `pestPressure`, management from tillage/residue/fertigation state). Consume `qDayByZone`/`fieldQDay` in crop quality or harvest settlement, and surface them in `buildObservation`/`get_grid_status`. Add a seed-1 assertion that each channel produces at least one non-neutral sample and that a `q_day` change reaches settlement.

---

## F4 — High: `get_grid_status` does not surface the layer/channel inventory (paged)

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448` returns only `{ cellM, checksum, moistureMm, zoneMoistureMm }`; `get_grid_status:450-538` pages *fields* at 25 (`readCursorLimit:82-95`) but never layers or channels. `ToolInvocationContext` does supply `gridWorld`/`seed`/`rollupCache` from `src/farmbench/runner/dispatcher.ts:1308-1318`, so the tool is reachable but shallow.

**Live-caller chain:** `get_grid_status` ← `observabilityToolEntries:1425` ← `src/farmbench/tools/registry.ts#TOOL_REGISTRY` ← `invokeTool` (probe A called it via `invokeTool(session, 'get_grid_status', { fieldId })`, `ok: true`). `liveGridSummary` ← `gridEntryFor`/`gridMoistureMean`/`cachedZoneMean` — but none of `LAYER_NAMES` or `QUALITY_CHANNELS` values.

**`--seed 1` probe:** `probe.ts#orientation` — `dataTopLevelKeys: ['grids','total','nextCursor']`, `gridRowKeys: ['fieldId','grid','liveGrid','activeOrders','dirtyZones']`, `liveGridKeys: ['cellM','checksum','moistureMm','zoneMoistureMm']`, `exposesAllLayerValues: false`. `probe4.ts` confirmed the geometry block is correct but the live block stays shallow.

**Impact:** The prompt's explicit condition — "`get_grid_status` must surface the per-field checksum and all layer/channel values (paged) so a missing layer is observable in a seeded run" — is unmet. An agent cannot see 17 of 18 layers or any of the six channels, so it cannot detect the dormant layers (F3/F5) or the coarsened-LOD reset (F1) through its only grid tool.

**Fix:** Add `inventory: { layers: LAYER_NAMES, channels: QUALITY_CHANNELS }` plus a paged `layers` and `channels` section (per-field means from `field.layers` and `runningDayQ`/`qDay`, same 25-item cursor) to `liveGridSummary`; add a `section` argument to `get_grid_status`, include `lastNightClosed`/`dirtyChunks`, and add a seed-1 tool probe asserting all 18 layer names and 6 channels appear across pages.

---

## F5 — High: ten soil layers are seeded once and never advanced

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:385-533` — the only layer write is `layers.moistureMm[cellIndex] = water.waterMm` at line 455; N/P/K are read at 463–477 but `nutrientCellTick`'s `uptakeN/P/K` results are discarded (only `nutrientQuality` is used, line 478). `ph`, `organicMatterPct`, `compaction01`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` are never referenced by the tick at all. `src/farmbench/engine/spatial/layers.ts#seedSoils:137-159` sets N and moisture noise once at alloc; `#allocFieldGrid:109-114` fills P/K/pH/OM once.

**Live-caller chain:** same tick chain as F1/F3 (`createAgronomySystem().run` → `applyGridTickToState` → `updateDirtyChunks`). Readers: `nutrientCellTick` in `kernels.ts:132-175` reads N/P/K; `fieldMean`/`zoneMean`/`hashCells`/snapshot loops read all names but do not advance them.

**`--seed 1` probe:** `probe2.ts#year-planted-layers` (1460 ticks, cellM 10) — `phosphorusKgHa {min:33.384624,max:33.384624}`, `potassiumKgHa {min:179.849777,max:179.849777}`, `ph {min:6.5,max:6.5}`, `organicMatterPct {min:4.168521,max:4.168521}` identical across all 1,620 cells; `compaction01`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` all `{min:0,max:0}`. `probe.ts#year-10m-layers` shows the same at a 1-zone field with no crop.

**Impact:** Allocation covers all 18 names, but only moisture is a live raster. The "full set of rasters that constitute grid truth" (`lat.md/spatial-realism.md#Grid truth:13-17`) is misleading: 10 soil layers are static seed values for the whole season, so no agent action or weather event can move them.

**Fix:** Write N/P/K depletion from `nutrientCellTick`'s `uptakeN/P/K`; advance `compaction01` from field compaction/tillage state, `emergence01` from stand emergence, `gddAccum` from the thermal tick, `sprayDeposit` from `sprayDepositCell` on spray work-order settlement, `weedSeedbank01` from `advanceWeedSeedbank`, and `damage01` from hail/pest damage. Add a seed-1 year test asserting each soil layer changes in ≥1 cell.

---

## F6 — Medium: published spatial helpers have no live production caller

**File/symbol:** `scripts/unused-exports-baseline.json:161-170` explicitly lists `coverage.ts:fullCoverPasses`, `grid-tick.ts:gridMemoryMBForEstimate`, `io.ts:benchNightClose`, `io.ts:headlandMask`, `io.ts:workedMean`, `kernels.ts:clampQuality`, `kernels.ts:sprayDepositCell`, `layers.ts:readCell`, `layers.ts:resampleLayer`. Additionally `src/farmbench/engine/spatial/parallel/lod.ts#enforceLOD:69` is called only by `tests/unit/parallel-rollup-cache.test.ts:118,133`, and `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000-1035` / `#decodeFieldDelta:1038-1069` are called only by `tests/unit/engine/grid-tick-wiring.test.ts:430,434` despite being advertised in `lat.md/spatial-realism.md#Grid truth:17`.

**Live-caller chain:** none in `src/` or `scripts/` for `readCell`, `resampleLayer`, `sprayDepositCell`, `headlandMask`, `workedMean`, `benchNightClose`, `fullCoverPasses`, `gridMemoryMBForEstimate`, `encodeFieldDelta`, `decodeFieldDelta`; `enforceLOD` only from a test. (Live contrasts: `zoneMean`/`fieldRollup` via `rollup-cache.ts:126,149`; `nightCloseSync`/`nightCloseShardedInline` via `validity/performance.ts` and `scripts/bench/*`; `rasterizePasses`/`workedFraction` via `work-orders.ts`.)

**`--seed 1` probe:** repository-wide `grep -rl --include='*.ts'` over `src scripts` for each symbol returned only its own definition file (e.g., `readCell` → `layers.ts`), with test-file counts of 0 for the nine baseline entries; `encodeFieldDelta` matched only `grid-tick.ts` in `src`/`scripts`.

**Impact:** `lat.md/spatial-internals.md#Cell kernels/#Coverage masks/#Delta encoding/#Level of detail` and `lat.md/engine-support.md#Zone commits and spatial health` describe these helpers as implemented capabilities. An agent reading the docs will expect a per-cell spray deposit, headland-aware roll-up, LOD thumbnail, or replay delta codec that does not exist on any live path.

**Fix:** Wire them into production where the lens needs them (`sprayDepositCell` → spray settlement; `headlandMask`/`workedMean` → zone rollups; `resampleLayer` → LOD observer; `encodeFieldDelta`/`decodeFieldDelta` → session snapshot replay; `enforceLOD` → `ensureFieldGrid`) or delete the declarations and update the lat.md anchors; remove wired entries from `scripts/unused-exports-baseline.json` and add `lat check`-visible `@lat:` backlinks.

---

## F7 — Low: the "seed a field under smoke" baseline is a no-op clock check

**File/symbol:** `src/farmbench/cli/commands/smoke.ts#runSmokeCommand` (named by `lat.md/cli-commands.md#Catalog and smoke:7-11` as checking only the phase clock).

**Live-caller chain:** `src/farmbench/cli.ts#runCli` → `runSmokeCommand`; output `kind: 'm0_noop_clock_smoke'` with `phasesAdvanced: 4`.

**`--seed 1` probe:** `bun run farmbench smoke --seed 1` → `{"kind":"m0_noop_clock_smoke","phasesAdvanced":4,"finalClock":{...,"ticks":4},"notice":"This smoke test does not run farm mechanics and is not a scored benchmark run.","stateHash":"e4f7b0d0…"}` — no field, zone, grid, layer, or checksum in the output.

**Impact:** The prompt's orientation step ("Seed a field under `bun run farmbench smoke --seed 1`") cannot be satisfied by the shipped smoke command; an agent following it would conclude no layers exist. No real gameplay is blocked, so Low severity.

**Fix:** Add a `--grid` option to smoke that allocates a realism field and prints `LAYER_NAMES.length`, `QUALITY_CHANNELS.length`, the checksum, and `liveGrid` shape; otherwise document in `lat.md/cli-commands.md#Catalog and smoke` that layer orientation requires `createRun`/`createSession`, not smoke.

---

## F8 — Low: LOD estimate divergence is documented ambiguously

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:118-119` = `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3` = 27, with the comment at lines 112–116 saying "bench docs count logical layers differently". `scripts/bench/tick-bench.ts:21` sets `LAYERS = 3`. `lat.md/spatial-internals.md#Level of detail:25-29` describes the estimate without naming the divergence.

**Live-caller chain:** `GRID_ESTIMATE_LAYERS` ← `ensureFieldGrid:306` (LOD decision) and `gridMemoryMBForEstimate:892` (no production caller); `LAYERS=3` ← `buildRasters` in the bench only.

**`--seed 1` probe:** `probe.ts#inventory` — `layerCount: 18`, `qualityChannelCount: 6`, `gridEstimateLayers: 27`; `allocation-1m` — `layersAllocated: 18`, `runningDayQAllocated: 6`, plus 3 scratch arrays = 27. `tick-bench --seed 1 --ticks 40` — `syntheticRealism.layers: 3`.

**Impact:** The estimate actually equals the real array count (27), so the "deliberate divergence" is only with the 3-layer perf harness, not with persisted inventory. An auditor could wrongly conclude the estimate overstates what is stored. The count is also coincidental: 6 dead `q*` buffers are counted while 2 live thermal arrays are omitted (stage 6).

**Fix:** Reword the `grid-tick.ts` comment and `lat.md/spatial-internals.md#Level of detail` to say the estimate counts 27 real resident arrays and that the divergence is with the bench harness's 3 synthetic layers; after F2/F5, assert `GRID_ESTIMATE_LAYERS` still equals the resident array count in a test.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `ensureFieldGrid` cell-count mismatch re-seeds the grid each tick at cellM 5/10; `q_day` collapses to 0 |
| F2 | Critical | Checksum hashes six dead `q*` buffers, omits `runningDayQ`/`qDay`/weights; tampering live state passes restore |
| F3 | High | Four of six quality channels hardcoded to 1 and `q_day` has no production consumer |
| F4 | High | `get_grid_status` exposes only checksum + moisture; 17 layers and 6 channels invisible |
| F5 | High | Ten soil layers stay at seed values across a 1460-tick year (only moisture written) |
| F6 | Medium | Nine baseline-confirmed + three test-only spatial helpers have no live caller |
| F7 | Low | `smoke --seed 1` is a no-op clock check; it seeds no field or layer |
| F8 | Low | LOD "divergence" is with the 3-layer bench harness, not the 27-array allocation |
