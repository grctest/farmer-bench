# Findings and fixes — layer-inventory farmer

**Verdict: READY-WITH-GAPS.** The full 18-layer + 6-channel inventory is allocated, hashed
(all 18 layers at Night/alloc; weights+channels+qDay in `gridLiveChecksum`) and persisted
with a `checksumV2` that restore requires; closed quality reaches harvest settlement.
Two agent-readiness gaps remain: layer/channel values are not exposed by any public tool
(H1), and eight declared rasters are never advanced in a default run (H2).

**Method:** source-verified only. No tests, harnesses or CI checks were run and no
fixed-seed dispatcher probe was executed (operator constraint); every finding cites a
`file#symbol` pair with its live-caller chain (caller included), not runtime output.

## Severity ranking

| ID | Severity | Finding | Primary file/symbol |
|----|----------|---------|---------------------|
| H1 | **High** | No public tool exposes per-layer or per-channel values; a missing/frozen layer is unobservable | `tools/registry/grid.ts#liveGridSummary` |
| H2 | **High** | Eight declared rasters never advance in a default run; reserved-kernel seam has no public producer | `grid-tick.ts#updateDirtyChunks:1223` / `run-config.ts#resolveRunConfig:244` |
| M1 | **Medium** | `get_grid_status` advertises cell paging but pages fields; no layer/channel paged block exists | `tools/registry/grid.ts#gridToolEntries[0].invoke` |
| L1 | **Low** | Tool reads process-global `lastStats` instead of world-scoped stats (cross-session leak) | `tools/registry/grid.ts:96` |
| L2 | **Low** | Docs/authority map wrongly say `sprayDepositCell` has no live engine caller | `lat.md/spatial-internals.md#Cell kernels:15`, `authority-map.ts:104` |
| L3 | **Low** | Three published helpers have no non-test caller (`encodeFieldDelta`, `verifyNightCloseParity`, `resampleFieldGridToCellM`) | `grid-tick.ts:2112`, `pool.ts:164`, `layers.ts:344` |
| L4 | **Low** | Snapshot format is strict v1 with no layer extension point | `spatial/io.ts#restoreGrid:126–159` |
| L5 | **Low** | `spatial-realism.md#Grid truth:23` understates the default-advanced layer set | `lat.md/spatial-realism.md:23` |

---

## H1 [High] Layer and channel values are not agent-observable

- **Where:** `src/farmbench/tools/registry/grid.ts#liveGridSummary` (49–132), called by
  `gridToolEntries[0].invoke` (145–254), registered via
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (`...gridToolEntries`, line 135).
- **Live-caller chain:** dispatcher `invokeToolCore` builds tool context with
  `gridWorld`, `seed`, `rollupCache`, `db`, `runId` (`runner/dispatcher.ts:1537–1554`) →
  `TOOL_REGISTRY` → `gridToolEntries[0].invoke` (`grid.ts:145`) → `liveGridSummary`
  (`grid.ts:217`) → `gridEntryFor` / `cachedZoneMean`; `snapshotLayers` from
  `persistence/grid-snapshots.ts#gridSnapshotStatus` (called at `grid.ts:172`).
- **Why:** the payload has `checksum`, `liveChecksum`, `moistureMm`, `zoneMoistureMm`,
  `fieldQDay`, `qDayByZone`, LOD/cache/strip metadata and dirty chunk ids, but **no value
  for the other 17 layers and none for the six quality channels**. `lastDayClose.channels`
  (per-channel means, `grid-tick.ts:1493–1496`) is computed and stored but never returned.
  Prompt stages 1/4/8 require the agent to see the inventory and to notice a missing or
  stuck layer in a seeded run; it cannot.
- **Fix:** in `liveGridSummary`, add a paged `layers` block built from `LAYER_NAMES` with
  `{ name, unit: LAYER_UNITS[name], fieldMean: fieldMean(entry.field, name),
  zoneMeans: cachedZoneMean(cache, entry.field, name, zone.id, strips[zone.id] ?? []),
  advancing: DEFAULT_ADVANCED_LAYERS.includes(name) }`, using the `strips` already computed
  at `grid.ts:68`; cap 25 names/page with `layerCursor`/`layerLimit`. Add a `channels`
  block from `entry.lastDayClose.channels` and/or `runningDayQ` means. Never emit raw
  raster arrays. Import `LAYER_NAMES`, `LAYER_UNITS`, `DEFAULT_ADVANCED_LAYERS`,
  `fieldMean` from `engine/spatial/layers.ts` and `QUALITY_CHANNELS` as needed.

## H2 [High] Eight declared rasters never advance by default

- **Where:** `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES:35–54` vs
  `#DEFAULT_ADVANCED_LAYERS:98–109`; writes at
  `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:1223–1237` guarded by
  `enableReservedKernels` (line 1223), sourced from
  `reservedRasterKernelsEnabled(state.runConfig)` at `grid-tick.ts:1582`.
- **Live-caller chain:** `facade.endPhase` → `tick.runTick` → agronomy system →
  `applyGridTickToState:1582` → `runCellKernels:1652/1711/1831` →
  `updateDirtyChunks:1223` → `advanceReservedKernels` (`reserved-kernels.ts:176`).
  Producer side: `run-config.ts#resolveRunConfig:244–246` emits
  `enableReservedRasterKernels` only when `selection.enableReservedRasterKernels === true`;
  grep of `src/farmbench/cli/**`, `tools/**`, `runner/**` finds no setter (only the
  validator `invariants-advanced-systems.ts:489` and the consumer `grid-tick.ts:1582`).
- **Why:** `emergence01`, `weedSeedbank01`, `qWater`, `qNutrient`, `qThermal`, `qPest`,
  `qPhysical`, `qManagement` are allocated, seeded, hashed and snapshotted but stay at
  their seed value (0) all year. The six `q*` rasters are a redundant mirror (settlement
  uses `runningDayQ` → `qDay`), so NAV is not distorted, but the published inventory
  claims liveness it does not have. A published seam with no producer is a defect.
- **Fix:** preferred — set `enableReservedRasterKernels: true` in
  `run-config.ts#resolveRunConfig` for the realism mode (or in `SPATIAL_DEFAULTS`) and add
  a `--reserved-raster-kernels` value-less switch beside `RUN_STRICT_SPECS` in
  `cli/commands/run.ts`, threading it through `CreateRunOptions`; the kernel writes at
  `grid-tick.ts:1223–1237` are already pure, deterministic and RNG-free. Alternative —
  remove the eight names from `LAYER_NAMES` and consequently from every hash/snapshot/
  tool loop. At minimum label them `advancing: false` (H1).

## M1 [Medium] Paging advertisement does not match the tool

- **Where:** `tools/registry/grid.ts#gridToolEntries` description (143–144) says "cells page
  at 25"; `invoke` builds `rows = fields.map(...)` (187–242) and calls
  `paginate(rows, cursor, limit)` (243) from `engine/zone-observability.ts#paginate`.
- **Why:** stage 4/6 require "all layer/channel values (paged)"; an agent paging `cursor`
  expecting cells gets at most 25 *fields* and no per-cell or per-layer record.
- **Fix:** change the description to "fields and layer rows page at 25" and add the H1
  layer block. If cell paging is genuinely intended, add `detail:'cells'` returning a
  bounded `cellIndex` window of the 18 scalar values per cell (never full rasters), using
  `readCell` (`layers.ts#readCell:226–238`).

## L1 [Low] Cross-session stat leak in `get_grid_status`

- **Where:** `tools/registry/grid.ts#liveGridSummary:96` calls `lastGridTickStats()` with no
  argument → module-global `lastStats` (`grid-tick.ts#lastGridTickStats:329–333`, assigned
  at 1859). `applyGridTickToState` also stores `world.lastStats` (1860), and the
  world-aware overload exists.
- **Why:** in a multi-run season (`season/orchestration.ts#orchestrateSeason`,
  `MAX_PARALLEL_RUNS_CAP`), the last ticking run overwrites the global, so one session's
  tool can display another run's `fieldQDay`/`qDayByZone`/`checksum`/LOD stats.
- **Fix:** `const stats = lastGridTickStats(world).find(...)` — `world` is already in scope
  at `grid.ts:60`.

## L2 [Low] `sprayDepositCell` misclassified in docs and authority map

- **Where:** `lat.md/spatial-internals.md#Cell kernels:15` says "no live engine system calls
  it"; `src/farmbench/validity/authority-map.ts#sprayDepositCell:104–110` says "called at
  grid-tick.ts:712" (actual line 1146) and labels it `advisory-with-caller`.
- **Live-caller chain:** `applyGridTickToState:1570` → `runCellKernels:1652` →
  `updateDirtyChunks:1146` → `kernels.ts#sprayDepositCell:206`; also
  `reserved-kernels.ts:106`. Its deposit/damage feed `physicalQuality`
  (`grid-tick.ts:1156–1158`) → `runningDayQ.physical` (1208) → `qDay` (1433) →
  `gridQualityFactorFor` (`crop-completion-harvest.ts:658`) → harvest value/NAV.
- **Fix:** update `spatial-internals.md:15` to name `grid-tick.ts#updateDirtyChunks:1146`;
  correct `authority-map.ts:108` line reference and rationale to reflect that the helper
  feeds cell quality and settlement (it still does not post a ledger entry itself).

## L3 [Low] Published helpers with no non-test caller

- **Where / caller evidence:**
  - `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:2112` — no `src/` caller;
    only tests (`grid-audit-fixes.test.ts:604`, `grid-tick-wiring.test.ts:438`,
    `p1-spatial-realism.test.ts:220`). The live phase encoder is
    `encodeRecordFieldDelta` (`grid-tick.ts:2135`) called from
    `grid-snapshots.ts#encodeAllLayerDeltas:78` → `persistGridSnapshots:51`.
  - `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity:164` — definition
    only (docs already acknowledge this at `spatial-internals.md:33`).
  - `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM:344` — definition only
    (docs acknowledge at `spatial-internals.md:43`).
- **Why:** stage 7 treats a published function with no live caller as a defect; the first
  is actively misleading because the docs name it as the phase-snapshot encoder.
- **Fix:** wire `encodeFieldDelta` into `snapshotFieldGrid`/`session-commit.ts#snapshotSessionGrid`
  for live-row snapshots, or amend `spatial-internals.md#Delta encoding` to name
  `encodeRecordFieldDelta` as the live encoder. Keep the other two explicitly test-only or
  remove them.

## L4 [Low] Snapshot format has no layer extension point

- **Where:** `src/farmbench/engine/spatial/io.ts#restoreGrid:126–159` rejects any
  `version !== 1`, requires `checksumV2`, and requires every current `LAYER_NAMES` entry
  to be present and cell-sized.
- **Why:** adding/removing a layer invalidates all prior snapshot records; there is no
  neutral default for a missing layer and no record naming the layer set.
- **Fix:** add `version: 2` with an explicit `layerNames` map; default an absent layer to
  neutral on restore and report the defaulting in a parity note; keep the v1 path for
  legacy records. Route all `LAYER_NAMES.map(...)` hash lists through one helper so a new
  layer cannot be added to allocation alone.

## L5 [Low] Grid-truth doc understates the live layer set

- **Where:** `lat.md/spatial-realism.md#Grid truth:23` says the default tick reads/writes
  only N/P/K, moisture and compaction.
- **Source:** `grid-tick.ts#updateDirtyChunks` also writes `ph`/`organicMatterPct`
  (1032–1039), `gddAccum` (1130–1132), `sprayDeposit` and `damage01` (1151–1155), all six
  `runningDayQ` accumulators (1200–1212) and `qDay` (1433–1438).
- **Fix:** replace that sentence with the ten `DEFAULT_ADVANCED_LAYERS` names and note that
  `qDay` is closed from `runningDayQ`, never from the six `q*` rasters.

---

## Verified working (source-verified, with callers)

- **Allocation:** `layers.ts#allocFieldGrid:161–193` creates one `Float32Array` per
  `LAYER_NAMES` entry (18), six `runningDayQ` arrays, two weights and `qDay`. Caller:
  `grid-tick.ts#ensureFieldGrid:768` and `io.ts#restoreGrid:134`.
- **Hashing:** `grid.ts#hashCells:283–343` is FNV-1a over little-endian Float32 bits in
  sorted-chunk order. All 18 layers hashed at alloc (`grid-tick.ts:778`), Night close
  (`refreshChecksum:814`, called at 1732) and snapshots (`io.ts:110,183`);
  `gridLiveChecksum:305–311` adds weights, six channels and `qDay`. Caller:
  `get_grid_status` (`grid.ts:101`) and replay (`grid-snapshots.ts:262`).
- **Persistence:** `io.ts#snapshotGrid:80–119` / `restoreGrid:122–191` round-trip every
  layer, weight, accumulator, `qDay` and dirty bits with `checksumV2`
  (`gridSnapshotChecksumV2:64–77`); `persistGridSnapshots:40–69` iterates every layer
  (`encodeAllLayerDeltas:71–83`) and verifies `record_hash` on read
  (`readLatestGridSnapshots:101–113`); replay caller `cli/commands/replay.ts:356`.
- **LOD estimate:** `grid-tick.ts#GRID_ESTIMATE_LAYERS:125–126` = 29, used only by
  `ensureFieldGrid:749`; `decideLOD`/`enforceLOD` and `gridMemoryMBForEstimate:1931`.
- **Live inventory helpers:** `LAYER_NAMES`/`QUALITY_CHANNELS` have production callers in
  allocation, hashing, ticking, snapshot and tool code (stage 7 table).
- **Settlement path:** `gridQualityFactorFor` (`grid-tick.ts:274`) is called by
  `crop-completion-harvest.ts:658`, `crop-completion.ts:1429`, `observe-views.ts:3003`.
- **Tool reachability:** `get_grid_status` is registered (`registry.ts:135`), not a
  placeholder (`registry.ts:963`), and the session supplies its `gridWorld`/`seed`/
  `rollupCache` context (`dispatcher.ts:1546–1547`).

## Resolved since prior audit

The prior report in this folder (READY-WITH-GAPS: F1 dormant layers, F2 unobservable values,
F3 doc understatement, F4 lagging checksum, F5 v1 format) was treated as a historical lead.
Current source shows:

1. **F4 (stored checksum lags mid-day) — partially resolved.** The distinction is now
   explicit in code (`grid-tick.ts:1832–1835`) and the tool publishes **both** `checksum`
   (archive) and `liveChecksum` (`grid.ts:100–101`), so a mid-day raster change is
   observable. It is retained only as a labelling nuance in stage 4, not a finding.
2. **"Legacy v1 checksum omits weights, channels and qDay" (e2e LOW-2) — resolved.**
   `io.ts#gridSnapshotChecksumV2:64–77` folds all rasters, both weights, all six
   accumulators, `qDay` and dirty bits, and `restoreGrid:128–133` requires it. The older
   `checksum` (`hashCells`) still covers rasters only, but restore will not accept a record
   without the complete `checksumV2`. The remaining v1 concern is extensibility (L4).
3. **"gddAccum advances on three of four phases" (e2e MEDIUM-1) — not reproduced in source.**
   `gddTick` is the daily thermal slice divided by 4 (`grid-tick.ts:1120–1126`) and
   `gddAccum` is incremented whenever dirty chunks run kernels in **all four** phases
   (`updateDirtyChunks:1130–1133`, called at 1711 Night and 1831 M/A/E). Not recorded as a
   finding; runtime was not probed.
4. **F1, F2, F3, F5 remain open** and are re-recorded with current evidence as H2, H1, L5
   and L4 respectively. F2 was escalated to High because the prompt's lens makes
   observability the primary agent-readiness gate.
5. Prior claims about `sprayDepositCell` being advisory/no-caller and `encodeFieldDelta`
   being the phase encoder are contradicted or refined by current source (L2, L3).
