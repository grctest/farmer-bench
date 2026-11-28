# Stage 5 — Zero-GDD fallback

A frozen March day (no GDD) stays finite via the unweighted thermal mean. `[SOURCE][RUNTIME]`

## Source

`closeDayCell:291-297`: for the `thermal` channel, if `thermalW > 1e-9` use `sum / thermalW`; else if `thermalCount > 0` use `thermalUnweighted / thermalCount`; else `0`. The fallback arrays are recorded by `accumulateQualityTick` and stored on the run-scoped `GridFieldEntry` (`grid-tick.ts:141-142,660-663`), then passed into `closeDayCell` as `running.thermalUnweighted` / `weight.thermalCount` (`:753,760-761`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- `closeDayCell` with `thermal:0`, `thermalUnweighted:0.8`, `thermalCount:1` and other channels at 1 → `0.956352499790037` (finite, less than 1).
- Same call with `thermalCount:0` and no unweighted samples → `0` (defined degradation, not NaN).

## Verdict

PASS — Night close always produces a finite `q_day`, matching `lat.md/spatial-internals.md#Cell kernels:11` and the snapshot-record thermal extension in `lat.md/spatial-realism.md#Grid snapshots:36`.
