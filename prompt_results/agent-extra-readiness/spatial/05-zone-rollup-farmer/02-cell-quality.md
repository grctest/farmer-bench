# 02 — Cell quality

## Scope

Verify `qDayForCell` produces a bounded, GDD-weighted quality value for each
cell.

## What works

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` (1182) is a pure geometric blend `Π Q_c^s_c`: it clamps each of the six channel inputs to `[0,1]`, defaults sensitivities to `1/6`, throws `RangeError` when the weights do not sum to 1 (probe 2: `sensitivityGuard: "RangeError"`), and clamps the product to `[0,1]` (probe 2: `0.8584`).
- GDD weighting lives one layer up in `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick`: the thermal channel is summed as `quality × gddTick`, and `qualityChannelMean` divides by the GDD weight with an unweighted fallback for zero-GDD days. Probe 2: two samples of thermal quality 1.0 (1 GDD) and 0.4 (99 GDD) close at 0.406, well below the plain 0.700 average.
- `closeDayCell` applies the same product to the live per-cell accumulators and returns 1 for a cell with no samples.

## What is broken or missing

- **`qDayForCell` has no live caller.** `rg` finds the export only in its own declaration; the live Night close calls `kernels.ts#closeDayCell` instead (`grid-tick.ts:1440`). It is a published helper reached only from unit tests (`spatial-nutrients-spray-health.test.ts`, `p1-spatial-realism.test.ts`), so the docs' `qDayForCell` citation is not the value the engine actually closes.
- **Documentation is imprecise:** `qDayForCell` itself takes no GDD weight; `lat.md/spatial-internals.md#Cell nutrient and spray health` describes it as the GDD-weighted per-cell value.

## Evidence

- `probes/probe-02-rollup-weighted.seed1.out` — `qDayForCell` bounded and sensitivity-guarded; GDD-weighted 0.406 vs plain 0.700.
- Source: `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick` / `#qualityChannelMean` / `#closeDayCell`; caller `src/farmbench/engine/spatial/grid-tick.ts:1440`.
- `rg -n "qDayForCell" src/` returns only `spatial-nutrients-spray-health.ts:1182`.

## Fix

Either wire `qDayForCell` into the live close (delegate `closeDayCell` to it) or delete the duplicate and retarget the `lat.md` anchors to `kernels.ts#closeDayCell`. Add a regression test asserting `qDayForCell(acc, DEFAULT_SENSITIVITIES)` equals the live `closeDayCell` for the same accumulators.

