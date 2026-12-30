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
