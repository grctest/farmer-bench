# Stage 5 — Zero-GDD fallback

Question: freeze a March day (no GDD); does `q_day` stay finite via the unweighted thermal sum/count instead of collapsing to zero?

## What the source shows

- `accumulateQualityTick` always adds `clampQuality(thermalQuality)` to `running.thermalUnweighted` and +1 to `weight.thermalCount`, independent of GDD (`src/farmbench/engine/spatial/kernels.ts:263-266`).
- `closeDayCell` (`kernels.ts:283-287`): for the thermal channel it uses `sum / thermalW` when `thermalW > 1e-9`, else `thermalUnweighted / thermalCount` when samples exist, else 0. So on a zero-GDD day (base 10 °C crop, frozen March) the thermal channel is the unweighted mean rather than 0/0.
- The unweighted arrays are per-entry (`GridFieldEntry.thermalUnweighted/thermalCount`, `grid.ts`-adjacent entry type in `grid-tick.ts:169-180`), persisted in `GridTickSnapshot` and restored by `restoreFieldGrid` (`grid-tick.ts:1470-1520`), so the fallback survives replay.
- `gddTick` is 0 when the mean temperature is at or below the base temp (`grid-tick.ts:832-838`), which is exactly the frozen-March case.
- If no samples at all exist for a cell, the thermal mean is 0 and the product is 0 by design (`kernels.ts:276-277` doc).

## Verdict

**PASS structurally.** The fallback cannot divide by zero and preserves the unweighted mean across persistence. I could not run the frozen-March probe under the batch rules, so the numeric result is not re-probed; the code path is complete and correct by inspection.
