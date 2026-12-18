# Stage 5 — Zero-GDD fallback

**Question:** freeze a March day (no GDD); does `q_day` stay finite via the unweighted thermal
sum/count instead of collapsing to zero?

Design anchor: `lat.md/spatial-internals.md#Cell kernels` — "zero-GDD fallback to the unweighted
thermal mean"; `lat.md/spatial-internals.md#Grid IO` / `lat.md/spatial-realism.md#Grid snapshots` —
fallback arrays survive snapshot/restore.

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` sets
  `gddTick = max(0, (tMin+tMax)/2 - baseTempC) / 4` (`:1120-1126`). A frozen day (average temperature
  at/below crop base) yields `gddTick = 0`, so weighted `running.thermal` and `weight.thermal` stay 0.
- `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick` still adds
  `clampQuality(thermalQuality)` to `running.thermalUnweighted` and increments `weight.thermalCount`
  on every tick (`:248-249,257`), independent of GDD. These are the unweighted arrays the question
  asks about.
- `src/farmbench/engine/spatial/kernels.ts#qualityChannelMean` (`:265-279`) uses thermal weight only
  when `thermalW > 1e-9`; otherwise it returns
  `running.thermalUnweighted / thermalCount` when `thermalCount > 0` (`:273-278`). So on a zero-GDD
  day the thermal channel is the **mean of sampled thermal quality**, not a divide-by-zero collapse.
  `thermalFallbackUsed` (`:282-284`) reports this condition.
- The fallback is observable in the close receipt: `closeNightChunks` counts `thermalFallbackCells`
  and records `gddWeight` / `zeroGdd` (`grid-tick.ts:1415-1416,1448-1450,1488-1502`).
- `thermalQuality` itself is finite and positive on mild freeze: `frostStressFactor(soilTempC, 0)`
  returns `1 + soilTempC/5` for sub-zero soil (`src/farmbench/engine/yield.ts:126-135`), so e.g.
  -1 °C gives 0.8 rather than 0 (assuming no heat stress, `heatStressFactor` returns 1 at/below
  threshold, `:114-123`). The fallback therefore yields a finite, non-collapsed `q_day`.
- Persistence: `GridTickSnapshot` carries `thermalUnweighted` and `thermalCount` per cell
  (`grid-tick.ts:1946-1948,1977-1978`); `restoreFieldGrid` validates and restores them
  (`:1995-2007,2024-2025`). Older records restore a neutral thermal history (doc:
  `lat.md/spatial-realism.md#Grid snapshots`).

## What is broken or missing

- No arithmetic gap found. One boundary case, not reachable on a processed cell: if a cell has
  `thermalCount === 0` and zero GDD, `qualityChannelMean` returns 0 (`:278`). `closeNightChunks`
  skips exactly that case (`:1432`) and `closeDayCell` returns 1 for a wholly unsampled cell
  (`kernels.ts:295-297`), so no live cell collapses.
- **not-re-probed:** the frozen-March zero-GDD probe was deliberately not executed (operator
  constraint). Evidence above is static; the receipt field to inspect at runtime is
  `entry.lastDayClose.zeroGdd` / `thermalFallbackCells`.

## Fix

None. Guard the invariant when changing `updateDirtyChunks`: every processed cell must increment
`thermalCount`, or the stage-3 no-sample skip must stay in place.

**Evidence:** source-verified with chain `updateDirtyChunks` → `accumulateQualityTick` →
`qualityChannelMean` → `closeDayCell`; snapshot/restore verified at `snapshotFieldGrid` /
`restoreFieldGrid`.
