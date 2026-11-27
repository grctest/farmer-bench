# 5 — Zero-GDD fallback

A frozen day with no GDD keeps `q_day` finite via the unweighted thermal sum/count; with no samples at all it degrades to 0 as documented.

- `[SOURCE]` `src/farmbench/engine/spatial/kernels.ts#closeDayCell:291-297`: thermal mean is `sum/thermalW` when `thermalW > 1e-9`, else `thermalUnweighted/thermalCount` when `thermalCount > 0`, else `0`. `accumulateQualityTick:251-252,260` records `running.thermalUnweighted` and `weight.thermalCount` exactly for this case. `closeNightChunks:753,760` loads `entry.thermalUnweighted[cellIndex]`/`entry.thermalCount[cellIndex]` into the kernel inputs; those arrays are snapshot-persisted (`grid-tick.ts:1078-1080`) so restored runs keep the fallback.
- `[PROBE]` Zero GDD with `thermalCount=4`, `thermalUnweighted=0.8` → `q_day = 0.225067289061092` (finite, non-zero). Zero GDD with `thermalCount=0`, `thermalUnweighted=0` → `0`. With GDD (`thermal=0.8*4`, `thermalW=4`) → `0.2969780683723206`. Three distinct outcomes confirmed at runtime.
- `[SOURCE]` `lat.md/spatial-internals.md#Cell kernels:11` and `lat.md/spatial-realism.md#Grid snapshots:36-37` describe the fallback and its persistence; both match source.

**Works:** the frozen-day fallback is real and persisted. **Broken for an agent:** no tool reports `thermalCount`/`thermalUnweighted` or a "zero-GDD day used fallback" flag. **Fix:** add a `fallbackChannels` counter to `GridFieldStats` and surface it in `get_grid_status` so an agent can tell a frozen day from a collapsed quality value.
