# Findings and fixes (14 — Layer-inventory farmer)

Severity counts: **2 high, 1 medium, 2 low**. Source-only audit; runtime not re-probed.

---

## HIGH-1 — No tool exposes layer or quality-channel values, and the advertised cell paging does not exist

**Evidence.**
- `src/farmbench/tools/registry/grid.ts:146-149` describes `get_grid_status` as "cells page at 25 with dirty-zone highlights", but the handler (`registry/grid.ts:134-256`) returns only field/grid summaries, zone moisture means, LOD/cache telemetry, active orders, dirty zone ids and persisted snapshot layer metadata. No cell or layer values.
- `snapshotLayers` (`registry/grid.ts:195-235` → `src/farmbench/persistence/grid-snapshots.ts:131-160`) names only the 18 `LAYER_NAMES`; `QUALITY_CHANNELS`, `tickWeight`, `tickWeightThermal` and `qDay` are never readable.
- `get_field_status` exposes scalar field soil, not grid rasters.

**Impact.** An agent cannot observe a missing, inert or corrupted layer; the whole inventory lens is unverifiable at runtime. A tool description promising cells the code never returns is also an honesty defect.

**Fix.** Implement paged cell reads in `get_grid_status` (cursor over `row*cols+col`, `limit ≤ 25`, per-layer values + `qDay` + weights), or correct the description. Add a per-field `layers: { name, checksum, nonZeroCells, lastWritePhase }` summary so inert layers are visible without dumping rasters.

---

## HIGH-2 — Eight raster layers are never advanced in a default run

**Evidence.**
- `emergence01`, `weedSeedbank01` and the six `q*` layers are written only inside `if (input.enableReservedKernels)` (`src/farmbench/engine/spatial/grid-tick.ts:936-948`), enabled by the opt-in `reservedRasterKernelsEnabled` (`grid-tick.ts:1149-1151`, `src/farmbench/engine/run-config.ts`), absent by default.
- The running-day channels do advance (`accumulateQualityTick`, `kernels.ts:240-270`), but the `q*` rasters they would feed stay zero.
- `gddAccum` is written (`grid-tick.ts:839-842`) but never read outside the reserved seam.

**Impact.** The declared inventory is 44% inert in the shipped configuration; `lat.md/spatial-realism.md#Grid truth` documents this, but it means the "every layer is live" guarantee is not met and snapshot contents are mostly seed values.

**Fix.** Either enable the reserved kernels by default when zones are present, or drop the inert layers from `LAYER_NAMES` and persist the quality channels only (`runningDayQ`/`qDay`). If they stay, expose `nonZeroCells` per layer so the agent sees which are live.

---

## MEDIUM-1 — `gddAccum` advances at 3/4 of the daily GDD slice

**Evidence.** `gddTick = max(0, mean − base) / 4` (`grid-tick.ts:832-838`) is applied only on M/A/E because Night returns before `updateDirtyChunks` (`grid-tick.ts:1210-1260`). `GRID_TICKS_PER_YEAR` is 1460 (`grid-tick.ts:144`).

**Impact.** The layer accumulates 75% of the documented annual GDD (and nutrient demand is likewise sliced over 1460 ticks but applied on 1095). Thermal **means** are unaffected; cumulative values are.

**Fix.** Accumulate at Night before the close, or use `/3` per accumulating tick and `/ (3 × 365)` for nutrient demand, updating the docs.

---

## LOW-1 — `resampleFieldGridToCellM` has no caller

**Evidence.** `src/farmbench/engine/spatial/layers.ts:284-352`; grep over `src/` and `scripts/` finds only the definition. It also builds a parity note with `maxGridMB: Number.MAX_SAFE_INTEGER` (`layers.ts:344-350`).

**Fix.** Delete it, or wire it into the LOD downgrade path (which is currently unreachable anyway) and cover it.

---

## LOW-2 — Legacy v1 snapshot checksum omits weights, channels and `qDay`

**Evidence.** `snapshotGrid`'s v1 `checksum` hashes only the 18 layers (`src/farmbench/engine/spatial/io.ts:113-116`); `checksumV2` covers the rest (`io.ts:73-81`). `restoreGrid` validates v2 only when present (`io.ts:129-136`), so a v1-only record restores weights/`runningDayQ`/`qDay` without integrity checking.

**Fix.** Require `checksumV2` on restore (reject v1-only records), or validate the non-raster arrays with their own digest.
