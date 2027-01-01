# Findings and fixes

Severity-ranked findings for the layer-inventory audit. Every finding cites either a file/symbol with its live-caller chain or a fixed-seed `--seed 1` probe. Full probe commands are in [verification.md](verification.md).

## High

### F1 — `get_grid_status` does not expose the declared layer/channel inventory

- File/symbol: `src/farmbench/tools/registry/grid.ts#liveGridSummary` (invoked by `get_grid_status`, registered at `gridToolEntries`, order 1.7).
- Evidence: `--seed 1` dispatcher probe returned `liveGrid` keys `[cellM, checksum, liveChecksum, moistureMm, zoneMoistureMm, lastNightClosed, lod, cache, strips]`. The only material value is `moistureMm`; no per-layer or per-channel values exist.
- The full inventory view is dashboard-only: `src/_elysia/app/src/sessions/observation.ts#spatialView` uses `LAYER_NAMES`, `QUALITY_CHANNELS`, `LAYER_UNITS`, `DEFAULT_ADVANCED_LAYERS` and `layerExtent`, but is not called by any agent tool.
- Impact: an agent cannot verify that all 18 layers and 6 channels are present, nor identify which layer changed when a checksum changes. This is the central gap for the "observable" requirement.
- Fix: in `liveGridSummary`, add a bounded `layers` array (name, unit from `LAYER_UNITS`, mean via `fieldMean`, extent via `layerExtent`, `advanced` flag from `DEFAULT_ADVANCED_LAYERS`) and a `qualityChannels` array (id, layer from `QUALITY_LAYER`, weight from `DEFAULT_SENSITIVITIES`). Keep the 25-row cap by returning a fixed 24-entry inventory or paging it.

### F2 — Default tick does not advance all declared layers and the agent is not told which

- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (default path) vs `#advanceReservedKernels` (opt-in).
- Evidence: `--seed 1` probe on a fallow field after 4 phases: only `moistureMm` changed; 17/18 layers stayed at seed values. `q*` raster means were `0`; with `runConfig.enableReservedRasterKernels = true`, `qPest = 0.8275`, `weedSeedbank01 = 0.04`. `DEFAULT_ADVANCED_LAYERS` lists 10 layers but has no engine/agent caller (dashboard `spatialView` only).
- Impact: documentation says the divergence is intentional, but an agent looking at the tool has no `advanced`/`seed-only` status and may interpret seed values as a broken layer.
- Fix: add the per-layer status to `get_grid_status` (see F1); either advance `q*` rasters from `qualityChannelMean` in `closeNightChunks` or make the status explicit in the response. If the benchmark expects "every layer live", promote the reserved kernels to the default path.

## Medium

### F3 — `bun run farmbench smoke --seed 1` does not seed a field or run mechanics

- File/symbol: `src/farmbench/cli/commands/smoke.ts#runSmokeCommand`.
- Evidence: actual output `kind: "m0_noop_clock_smoke"`, `phasesAdvanced: 4`, `notice: "This smoke test does not run farm mechanics and is not a scored benchmark run."`
- Impact: the prompt's prescribed smoke probe cannot be used to observe the grid inventory; an operator/agent following it would conclude the grid works from a run that never touches it.
- Fix: add a `--grid` flag (or a `smoke_grid` variant) that creates a realism run, allocates the field grid, asserts `LAYER_NAMES`/`QUALITY_CHANNELS` buffers, and reports `gridLiveChecksum`. Keep the fast clock-only mode as default.

### F4 — Fallow seeded field produces no `qDay`/settlement evidence and no explanation

- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (Night `isCroppedField` branch) and `src/farmbench/tools/registry/grid.ts#liveGridSummary`.
- Evidence: seeded `F-001` after 4 phases reports `lastNightClosed: null`, `fieldQDay: 1`, `qDayByZone: {}`, `dirtyClosed: 0`. `gridQualityFactorFor` consequently returns `1`.
- Impact: an agent cannot tell "grid tick ran but there is no crop to close" from "grid tick did not run"; it also cannot see that `qDay` will begin filling after planting.
- Fix: include `cropped` and `closeSkippedReason` (`no-live-crop`, `clean-chunks`) in the `liveGrid` payload; also expose whether `gridQuality` has an entry for the field.

### F5 — Full layer inventory is not published in the agent API; `DEFAULT_ADVANCED_LAYERS`/`LAYER_UNITS` are dashboard-only

- File/symbol: `src/farmbench/engine/spatial/layers.ts#DEFAULT_ADVANCED_LAYERS`, `#LAYER_UNITS`, `#QUALITY_LAYER`, `#layerExtent`.
- Live caller chain: only `src/_elysia/app/src/sessions/observation.ts#spatialView` (dashboard) references them; no engine or tool caller.
- Impact: two sources of truth can drift; the agent surface and the operator surface disagree about which layers are live.
- Fix: import these into `src/farmbench/tools/registry/grid.ts` (or a shared observation helper) so both surfaces render the same inventory.

### F6 — `bun test tests/unit/engine/grid-tick-wiring.test.ts` is currently failing 4/18 tests

- File: `tests/unit/engine/grid-tick-wiring.test.ts`.
- Observed: 14 pass, 4 fail (plus one 5 s timeout on a heavy test):
  - `§B gate: standard stays bit-identical` — `gridTickEnabled(state)` returned `true` for `buildStartingState(catalog)` and `gridEntryFor` was defined; these tests assume a legacy `standard` state that the single-realism config no longer produces.
  - `§B acceptance: 1-zone uniform ≡ legacy scalar` — `night.nutrientQByZone['Z-01']` was `undefined`.
  - `§B slot order: planted zone stands accrue GDD` — `after[0].cropStand.qualityAccumulator` was `null`.
- Impact: unreliable regression signal for the layer-advancement path; the failures may be stale fixtures or real regressions.
- Fix: update the `standard` tests to use a state without `gridRef`/zones (or accept the forced realism config), and investigate the two zone-mean/GDD-accumulator failures against `zoneStripsForField` and the agronomy tick.

### F7 — `liveChecksum` is whole-world, not per-field

- File/symbol: `src/farmbench/tools/registry/grid.ts` (line ~193) computes `gridLiveChecksum(gridContext.gridWorld)` once and attaches it to every field row.
- Impact: with multiple fields, an agent cannot tell which field changed when `liveChecksum` changes.
- Fix: add a per-field live checksum computed over that field's entry arrays, or expose the entry checksum from `entry.field` after a live recompute.

## Low

### F8 — Unused public helpers

- `src/farmbench/engine/spatial/layers.ts#readCell` has no caller anywhere.
- `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM` / `#resampleLayer` have no live caller in `engine/` or `scripts/` (docs acknowledge the former).
- Fix: wire `readCell` into a bounded cell-sample field on `get_grid_status`, or annotate/remove the unused helpers.

### F9 — Snapshot layer values are not observable, only metadata

- `src/farmbench/tools/registry/grid.ts` `snapshotLayers` returns layer name, delta checksum, and dirty chunk ids, but no values.
- Fix: return a bounded per-layer mean/checksum from the restored snapshot so an agent can compare live vs persisted state.

## Verification summary

- `source-verified`: `LAYER_NAMES` 18 entries, `QUALITY_CHANNELS` 6, `GRID_ESTIMATE_LAYERS = 29`, full hash/snapshot coverage, live callers as listed.
- `runtime-probed`: `--seed 1` allocation (18/18 layers, 6/6 channels), fallow-day advancement (only moisture changed), nitrogen checksum delta (`e0921b97 → 2d51e8f7`), snapshot round-trip mismatch `[]`, persisted replay checksum `c0730ab2`, `get_grid_status` liveGrid keys.
- `limited`: full 365-day dispatcher year was not re-run; committed seed-1 year artifact inspected instead.

---

# Implementation status

All nine findings are implemented and verified against the current tree. The
default tick still advances only the documented subset of rasters (a deliberate
contract in `lat.md/spatial-realism.md#Grid truth`); it is now **labelled** per
layer (`status: advanced | seed-only`) instead of silently showing seed values.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/tools/registry/grid.ts`: `layerInventoryRows`, `qualityChannelRows`, `cellSamplesFor`, `liveGridSummary` (allocated + preview paths) | `tests/unit/engine/layer-inventory-observability.test.ts` — "get_grid_status publishes all 18 layers and 6 channels with status" (18/18 allocated, 6/6 channels, unit/status/mean/min/max asserted). `bun run farmbench smoke --grid --seed 1` → `declaredLayerCount: 18`, `allocatedLayerCount: 18`, `qualityChannelCount: 6` |
| F2 | High | Implemented and verified | `grid.ts`: per-layer `status` from `DEFAULT_ADVANCED_LAYERS`; `grid-tick.ts`: `gridFieldCropped` exported for the Night-close gate | Same test: 10 layers `advanced`, 8 `seed-only` (`emergence01`, `weedSeedbank01`, `qWater…qManagement`); `cropped: false`, `closeSkippedReason: 'no-live-crop'` on the fallow seeded field |
| F3 | Medium | Implemented and verified | `src/farmbench/cli/commands/smoke.ts`: `SMOKE_GRID_SPEC` (`--grid`), `SMOKE_CELL_M_SPEC` (`--cellM`), `runGridSmoke` | `bun run farmbench smoke --grid --seed 1` → exit 0, `kind: grid_inventory_smoke`, 18 layers, 6 channels, `missingLayers: []`, `liveChecksum` + `fieldLiveChecksum`; covered by the "smoke --grid (F3)" test. Clock-only default unchanged (`m0_noop_clock_smoke`) |
| F4 | Medium | Implemented and verified | `grid.ts`: `gridCloseSkippedReason`, `liveGrid.cropped`, `liveGrid.closeSkippedReason` (`no-live-crop`, `no-night-closed-yet`, `clean-chunks`, `unallocated`), `liveGrid.gridQualitySettled` | Test "fallow field reports cropped=false and closeSkippedReason=no-live-crop" |
| F5 | Medium | Implemented and verified | `grid.ts` imports `DEFAULT_ADVANCED_LAYERS`, `LAYER_UNITS`, `QUALITY_LAYER`, `layerExtent`, `fieldMean`, `readCell` (same source of truth as the dashboard `spatialView`) | `bunx biome check` clean; test asserts every `unit === LAYER_UNITS[name]` and status from `DEFAULT_ADVANCED_LAYERS` |
| F6 | Medium | Implemented and verified | No source change required in this pass — the stale `standard` fixtures were already re-based to the single realism config (`the opening state carries gridRef + zones`, `4-tick run is deterministic and notice-free`) and the two functional tests were already repaired upstream | `bun test tests/unit/engine/grid-tick-wiring.test.ts` → **20 pass / 0 fail** (8254 expects, 136.65 s), including `1-zone uniform ≡ legacy scalar` and `planted zone stands accrue GDD` |
| F7 | High | Implemented and verified | `grid-tick.ts`: `gridLiveChecksums` (per-field map + world digest in one pass), internal `fieldLiveChecksum`; `grid.ts`: `liveGrid.fieldLiveChecksum`; `gridLiveChecksum` now delegates to `gridLiveChecksums().world` | Test "fieldLiveChecksum changes when one layer is mutated" — mutating `nitrogenKgHa[0] += 10` changes `fieldLiveChecksum` and the world digest; `gridLiveChecksums(world)` equals the tool payload |
| F8 | Low | Implemented and verified | `layers.ts#readCell` wired into `grid.ts`: `cellSamplesFor` (3 bounded cells × 18 layers on `liveGrid.cellSamples`); `resampleLayer`/`resampleFieldGridToCellM` annotated `@intentional-unwired` with reasons | Test asserts `liveGrid.cellSamples` has 3 samples each carrying all 18 layer keys |
| F9 | Low | Implemented and verified | `grid.ts`: `snapshotLayerStats` + `snapshotLayers[*].mean/min/max` from the persisted base rasters | Test "snapshotLayers publish bounded per-layer mean/min/max" — 18 rows, numeric `mean/min/max` |

## Additional same-scope fixes

- **LOD estimate reconciliation (stage 06):** `liveGrid.lod` now publishes
  `estimateLayers: 29`, `namedLayers: 24` and `allocatedArrays: 29` (preview path
  publishes `allocatedArrays: null`), so the 29-vs-24 divergence is readable from
  the agent tool. Asserted in the first layer-inventory test.
- **Tool description / reference docs:** `get_grid_status` description updated
  and `docs/reference/tools/observe.json` regenerated with `bun run docs:tools`.
  `lat.md/tool-plumbing.md`, `lat.md/cli-commands.md` and
  `lat.md/tests/unit-engine.md` updated; `lat check` shows no new diagnostics
  (308 pre-existing errors elsewhere remain unchanged).

## Intentional behaviour changes

- `get_grid_status.liveGrid` response grows by: `layers` (18 rows), `qualityChannels`
  (6 rows), `cellSamples` (3 rows), `fieldLiveChecksum`, `cropped`,
  `closeSkippedReason`, `gridQualitySettled`, and `lod.estimateLayers/namedLayers/allocatedArrays`.
  All additive and bounded; no per-cell raster array enters the payload.
- `smoke --grid` is new; the default `smoke` output is unchanged.
- `gridLiveChecksum` output is byte-identical to before (same fold, same keys).

## Not regenerated (comparability note)

- The committed seed-1 year artifacts (`realism/bench/bench.json`,
  `realism/baseline/2026-12-01/baseline.perf.json`) were **not** regenerated and
  still carry performance/hash evidence only, not a per-layer coverage block.
  Adding that block would require a full-year run plus golden/reference
  regeneration, which is out of scope here; the simulation itself was not
  changed, so those artifacts remain comparable.
