# Stage 2 — Cell quality

## Question

Does `qDayForCell` produce a bounded, GDD-weighted quality value for each cell, and is it the per-cell input to the live rollup?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health` names `qDayForCell` and `qDayRollup` as the pair that "aggregate cell quality". `lat.md/spatial-internals.md#Cell kernels` says `closeDayCell` closes the day as `q_day = Π Q_c^s_c` with sensitivities that sum to one and a zero-GDD fallback; `lat.md/core-primitives.md#Units` pins GDD as canonical Celsius-days.

## What works

- `qDayForCell` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1113-1139`) is bounded and normalized: it clamps each channel to `[0,1]`, requires weights to sum to 1 (throws `RangeError` otherwise), and returns `clamp(Π value^weight)`.
- `--seed 1` probe (direct call, no model): all channels `1 → 1`; `water:0 → 0`; `water:0.5 → 0.8908987181403393` (`0.5^(1/6)` with six equal weights); `water:-3, pest:9 → 0` (clamped). The function is mathematically sound.
- The live Night close does use a bounded geometric blend: `closeDayCell` (`src/farmbench/engine/spatial/kernels.ts:270-301`) multiplies `clampQuality(mean)^sensitivity` over the six channels using `DEFAULT_SENSITIVITIES`, with a thermal-count fallback when GDD weight is zero.

## What is broken or missing for an AI agent

- **`qDayForCell` has no live caller anywhere in `src/`.** A caller census finds only its definition and `tests/unit/engine/spatial-nutrients-spray-health.test.ts:32,398,480`. The live per-cell value is produced by `closeDayCell` at `src/farmbench/engine/spatial/grid-tick.ts:625`, which is then mapped into `cellsByZone` at `grid-tick.ts:647-649`. The published helper and the live implementation are two copies of the same formula; the doc anchor points at the dead one.
- Consequently the agent-facing guarantee "per-cell quality is the input to the rollup in a live tick" holds only in the sense that *some* bounded q_day is passed; `qDayForCell` itself never runs in a season.

## Fix

1. Make `closeDayCell` delegate to `qDayForCell` (build the `CellQualityAccumulators` from the closed channel means and pass `DEFAULT_SENSITIVITIES`), so the documented helper is the single implementation and the live tick exercises it.
2. Alternatively delete `qDayForCell` and repoint `lat.md/spatial-internals.md#Cell nutrient and spray health` to `closeDayCell`. Do not leave two untested-against-each-other copies of the quality blend.

## Evidence citations

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113-1139`; `src/farmbench/engine/spatial/kernels.ts#closeDayCell:270-301`, `#DEFAULT_SENSITIVITIES:305`; `src/farmbench/engine/spatial/grid-tick.ts:625,647-649`; caller census `qDayForCell` → 1 definition in `src/`, 3 references in tests; `--seed 1` probe values `all1=1`, `water0=0`, `water0.5=0.8908987181403393`, `neg-clamp=0`.
