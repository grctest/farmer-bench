# Stage 3 — Advancement

**Question:** do M/A/E/N ticks update all running-day quality channels and weights per
cell? Do all declared layers advance?

## Contract (docs)

- `lat.md/spatial-realism.md#Grid truth` (line 23): "By default the live tick reads or
  writes only the N/P/K, moisture and compaction layers; `q_day` is closed from the
  `GridFieldEntry` running-day accumulators, never from the six `q*` rasters. The remaining
  layers are allocated, seeded, hashed and snapshotted but are not advanced or read …
  unless a run opts into the reserved-kernel seam."
- `lat.md/spatial-internals.md#Cell kernels` (line 11): the same water/ET/GDD/nutrient
  slice runs in every phase; Night is a real fourth slice; `accumulateQualityTick`
  collects GDD-weighted samples and `closeDayCell` closes `q_day = prod Q_c^s_c`.
- `lat.md/spatial-realism.md#Grid truth` (line 25): the reserved-raster-kernel seam is
  opt-in via `run-config.ts#reservedRasterKernelsEnabled`.

## What works (source-verified)

`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (884–1241), reached from
`applyGridTickToState` → `runCellKernels` at lines 1711 (Night) and 1831 (M/A/E), over
`entry.dirty.dirtyList()`:

- **Mirrored/written by default:** `compaction01` (1026), `ph` and `organicMatterPct`
  (1032–1039, zone-soil aware via `zoneSoilRowsForField`), `moistureMm` via `waterCellTick`
  (1042–1051), N/P/K pool debits via `nutrientCellTick` (1107–1118), `gddAccum`
  (1130–1133), `sprayDeposit` and `damage01` via `sprayDepositCell` (1146–1155).
- **All six running-day channels** `water|nutrient|thermal|pest|physical|management` are
  accumulated per cell at 1200–1212 via `accumulateQualityTick` (1159–1167), together with
  `tickWeight`, `tickWeightThermal` and the thermal fallback arrays (1213–1220).
- **Night close:** `closeNightChunks` (1326–1514) calls `closeDayCell` per worked cell
  (1433–1438), writes `qDay`, publishes `lastDayClose.channels` (1493–1496), rolls zones
  with `qDayRollup` (1482), and clears the accumulators (1460–1469).
- **Settlement:** closed quality is read by `gridQualityFactorFor` (274–287) from live
  callers `crop-completion-harvest.ts:658`, `crop-completion.ts:1429` and
  `observe-views.ts:3003`, so channel quality changes harvest value — not just a notice.

**Live-caller chain:**
`facade.endPhase` → `tick.runTick` → agronomy system → `applyGridTickToState`
(`grid-tick.ts:1570`) → `runCellKernels` (`1652`) → `updateDirtyChunks` (`884`) →
`waterCellTick`/`nutrientCellTick`/`sprayDepositCell`/`accumulateQualityTick`
(`kernels.ts`) → `closeNightChunks` (`1326`) → `closeDayCell` (`kernels.ts#closeDayCell`).

## What is broken or missing

- **H2 (High).** Eight declared rasters never advance in a default run:
  `emergence01`, `weedSeedbank01` and `qWater`, `qNutrient`, `qThermal`, `qPest`,
  `qPhysical`, `qManagement`. Their only writes are
  `grid-tick.ts:1223–1237` (`for (const patch of advanceReservedKernels(...))`), guarded by
  `input.enableReservedKernels` (1223), which comes from
  `reservedRasterKernelsEnabled(state.runConfig)` at `grid-tick.ts:1582`.
  `run-config.ts#resolveRunConfig:244–246` sets `enableReservedRasterKernels` only when a
  caller supplies `selection.enableReservedRasterKernels === true`; a grep across
  `src/farmbench/cli/**`, `src/farmbench/tools/**` and `src/farmbench/runner/**` finds no
  setter (only the validator at `invariants-advanced-systems.ts:489` and the consumer at
  `grid-tick.ts:1582`). So in a default fixed-seed run these eight arrays keep their
  allocation values (0) all year, yet are hashed, snapshotted and named in the inventory.
- The six `q*` rasters are a redundant mirror: settlement uses `runningDayQ` → `qDay`, so
  a frozen `q*` raster does not currently distort NAV, but it does make the published
  inventory overstate what is live.
- The doc sentence "reads or writes only the N/P/K, moisture and compaction layers"
  (`spatial-realism.md:23`) is **stale** — see finding L5.

## How to fix

Preferred: make the reserved kernels the default for realism runs by setting
`enableReservedRasterKernels: true` in `SPATIAL_DEFAULTS`/`resolveRunConfig`
(`run-config.ts`) and exposing a `--reserved-raster-kernels` switch alongside
`RUN_STRICT_SPECS` in `cli/commands/run.ts`, then keep the kernel writes at
`grid-tick.ts:1223–1237` (already pure and deterministic). Alternative: remove the eight
dormant names from `LAYER_NAMES` and from the snapshot/hash loops. At minimum, mark them
`advancing: false` in the tool payload (finding H1) so a seed-only value is never presented
as live.

## Evidence

source-verified; no runtime probe. `bun test tests/unit/engine/grid-tick-wiring.test.ts`
was named as a probe by the prompt but was deliberately not executed.
