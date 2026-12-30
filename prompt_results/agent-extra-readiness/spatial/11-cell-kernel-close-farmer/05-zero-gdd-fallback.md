# Stage 5 — Zero-GDD fallback

**Question:** freeze a March day (no GDD); does `q_day` stay finite via the unweighted thermal sum/count instead of collapsing to zero?

## What the docs promise

- `lat.md/spatial-internals.md#Cell kernels`: `closeDayCell` uses a zero-GDD fallback to the unweighted thermal mean and a neutral 1 for a cell with no samples.
- `lat.md/spatial-realism.md#Grid snapshots`: the tick extends snapshots with per-cell thermal sums/counts so a restored run keeps the fallback.

## What the code does (source-verified)

- `accumulateQualityTick` (`kernels.ts:237-263`) always adds:
  - `running.thermalUnweighted += clampQuality(thermalQuality)`,
  - `weight.thermalCount += 1`;
  and only weights the main thermal sum when `gddTick > 0` (`weight.thermal += gddTick`).
- `qualityChannelMean` (`kernels.ts:265-280`): for the `thermal` channel, if `weight.thermal > 1e-9` it divides by the GDD weight; otherwise it divides `thermalUnweighted` by `thermalCount` (or returns 0 if count is 0).
- `thermalFallbackUsed` (`kernels.ts:282-284`) reports `thermalWeight <= 1e-9 && thermalCount > 0`; `closeNightChunks` counts `thermalFallbackCells` and sets `dayClose.zeroGdd = gddWeight <= 1e-9` (`grid-tick.ts:1456`, `1495-1508`).
- The fallback arrays are entry-local (`GridFieldEntry.thermalUnweighted`/`thermalCount`, `grid-tick.ts:190-191`) and are persisted/restored with explicit length validation (`snapshotFieldGrid`/`restoreFieldGrid`, `grid-tick.ts:1960-2040`).

## Runtime evidence

- Probe P1: 4 ticks with `gddTick = 0`, all channels 0.8 except thermal 0.5 → `thermalFallbackUsed = true`, `thermalMean = 0.5` (not 0), `qDay = 0.7282256812104322` (finite). With `gddTick = 1`, the weighted thermal mean is 0.8 and the fallback flag is false.
- Probe P2 (frozen March, `baseTempC = 50 °C`, day 75, 4,096 cells, live `applyGridTickToState`): `dayClose.zeroGdd = true`, `dayClose.gddWeight = 0`, `dayClose.thermalFallbackCells = 4096`, `qDayRaster` finite on all 4,096 cells, `min = max = 1`, `qDayByZone['Z-01'] = 1`.
- Probe P2 stressed variant: same zero-GDD flags; thermal channel is 1 (not 0) while water/nutrient drive `q_day` to 0; the fallback does not manufacture a spurious zero.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **Works:** on a zero-GDD day the close uses the unweighted thermal mean and stays finite; the flag/count is recorded in `GridFieldEntry.lastDayClose` and the raw arrays restore from snapshots.
- **Gap:** no public tool surfaces `lastDayClose.zeroGdd` / `thermalFallbackCells`, so the agent cannot confirm the fallback fired from the tool surface (F-03).
