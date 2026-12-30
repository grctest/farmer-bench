# 02 — Allocation

## Question

Does grid allocation create a typed array for every name in the layer list, not just moisture?

## Answer

**Yes.** Allocation covers the complete declared inventory.

## Source verification

- `src/farmbench/engine/spatial/layers.ts#allocFieldGrid` creates a `Record<LayerName, Float32Array>` and loops `for (const name of LAYER_NAMES)` before creating one `Float32Array(grid.cells)` per layer.
- `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` has 18 names: N/P/K, pH, OM, moisture, compaction, emergence, GDD, spray deposit, weed seedbank, damage, and six `q*` layers (`qWater`, `qNutrient`, `qThermal`, `qPest`, `qPhysical`, `qManagement`).
- `allocFieldGrid` also allocates `runningDayQ` for every `QUALITY_CHANNELS` entry, `tickWeight`, `tickWeightThermal`, and `qDay` (filled with 1). `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` adds the two entry-local thermal fallback arrays (`thermalUnweighted`, `thermalCount`) and seeds soils via `seedSoils`.
- Caller chain: `applyGridTickToState` → `ensureFieldGrid` → `allocFieldGrid` (`src/farmbench/engine/spatial/grid-tick.ts:1596`, `:761`).

## Runtime probe (`--seed 1`)

On a 64×64 m realism field (`4,096` cells):

| Check | Result |
|---|---|
| All 18 `LAYER_NAMES` are `Float32Array(cells)` | yes, 18/18 |
| All 6 `runningDayQ` channels are `Float32Array(cells)` | yes, 6/6 |
| `tickWeight` / `tickWeightThermal` / `qDay` sized | yes |
| Entry-local `thermalUnweighted` / `thermalCount` sized | yes |
| `gridMemoryBytes` on allocated entry | `475136` = `4096 × 29 × 4` |
| Memory estimate | `GRID_ESTIMATE_LAYERS = 29`, `gridMemoryMBForEstimate = 0.453125` MB |

No declared layer lacks a buffer.

## What works

- Allocation is complete and uniform; there is no moisture-only special case.
- `seedSoils` seeds nitrogen and moisture noise deterministically by cell-keyed RNG; the other layers start at their soil defaults or zero.

## What is broken or missing for an agent

- The allocation is invisible to the agent: `get_grid_status` reports geometry and moisture only (see [01-orientation.md](01-orientation.md)).
- No tool reports the allocated layer names/units, so an agent cannot distinguish "the layer exists and stayed at seed value" from "the layer was never allocated".

## How to fix

- Expose the allocation inventory in `get_grid_status` (layer name, unit, length, allocated=true, mean, extent).
- Keep `LAYER_NAMES` as the authoritative list and reuse `src/farmbench/engine/spatial/layers.ts#LAYER_UNITS` in the tool response rather than duplicating a list.
