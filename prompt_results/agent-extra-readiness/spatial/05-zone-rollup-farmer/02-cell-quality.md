# Stage 2 — Cell quality (`qDayForCell`)

**Question (prompt §3.2):** does `qDayForCell` produce a bounded, GDD-weighted quality value
for each cell, and is per-cell quality the actual input to the rollup in a live tick?

**Docs consulted:** `lat.md/spatial-internals.md#Cell nutrient and spray health` —
"`qDayForCell` throws unless sensitivities sum to 1 and uses a geometric blend so one failed
channel drives quality toward zero; `qDayRollup` averages cells per zone then weights zone
means by acres"; `lat.md/spatial-internals.md#Cell kernels` — `accumulateQualityTick` /
`closeDayCell` with `DEFAULT_SENSITIVITIES` summing to one and zero-GDD fallback;
`lat.md/spatial-realism.md#Grid truth` — `q_day` is closed from running-day accumulators at
Night only, never from the six `q*` rasters.

## What works (source-verified)

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` (`:1169-1195`) is
  correct in isolation: it clamps each channel to `[0,1]`, throws `RangeError` unless the
  weights sum to 1 within `1e-6` (`:1182-1185`), computes `Π Qc^sc` (`:1188-1193`) and
  clamps the result to `[0,1]` (`:1194`).
- The **live** per-cell close is
  `src/farmbench/engine/spatial/kernels.ts#closeDayCell` (`:290-321`) called from
  `grid-tick.ts#closeNightChunks:1433-1437` with
  `kernels.ts#DEFAULT_SENSITIVITIES` (`:324-331`):
  `water .25, nutrient .2, thermal .2, pest .15, physical .1, management .1`. Thermal uses
  its GDD-weighted accumulator (`tickWeightThermal`) with an unweighted zero-GDD fallback
  (`grid-tick.ts:1421-1432`). The closed value is written to `entry.field.qDay[cellIndex]`
  (`:1438`), which is exactly the array the rollup reads (`:1477-1479`).

## What is broken or missing for an agent

- **`qDayForCell` has no live caller.** All callers are tests:
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts:34,435,518` and
  `tests/unit/engine/p1-spatial-realism.test.ts:51,277-296`. There is no call from
  `engine/` or `tools/` (grep across `src/` returns only the definition). The documented
  helper is therefore a published but dead surface.
- **Its default disagrees with the live weighting.** `qDayForCell` defaults every omitted
  sensitivity to `1/6` (`:1181`), whereas the live close uses `DEFAULT_SENSITIVITIES`
  (`kernels.ts:324-331`). A caller that trusts the helper's default gets a different number
  from the actual settled cell quality. The unit test only proves equality when explicit
  sensitivities are passed (`p1-spatial-realism.test.ts:277-296`).
- **No tool exposes per-cell quality.** `get_zone_detail` pages synthetic cells
  (`observability.ts:1326-1329`) with no `qDay` value; `get_grid_status` pages geometry and
  dirty zones, not cell quality. An agent cannot inspect the input to the rollup from the
  public tool surface — only the closed zone/field means.

## How to fix

1. Make `qDayForCell` delegate to `closeDayCell`/`DEFAULT_SENSITIVITIES` (default the
   sensitivities from that constant rather than `1/6`), or remove the helper from the docs
   and keep one authority for the geometric close.
2. If retained for explainability, give it a live caller: publish a bounded per-cell
   quality read in `get_zone_detail` (e.g. `qDay` per cell for the requested page) sourced
   from `state.gridQuality`/the caller's grid world, so the agent's diagnostic matches the
   settled value.

**Evidence:** source-verified — `qDayForCell:1169-1195` (definition, only test callers),
live chain `agronomy.ts:2261 → applyGridTickToState:1570 → closeNightChunks:1326 →
closeDayCell(grid-tick.ts:1433) → qDay[cellIndex]:1438 → qDayRollup:1482`. No runtime probe.
