# Stage 6 — Unwired helper

## Question

Find live callers of `cellWeatherInputs`; is it consumed by a tick or tool, or only built in docs/tests?

## Intended contract (docs)

`src/farmbench/engine/spatial/weather-field.ts:11-13` states `cellWeatherInputs` is "the live helper used by the realism_v1 grid tick" to convert a day-level weather slice into per-cell simulation inputs. The audit prompt suspects this helper is intentionally unwired; the task is to verify rather than repeat that claim.

## What works

- **Premise corrected — the helper IS live.** `src/farmbench/engine/spatial/grid-tick.ts:104` imports `cellWeatherInputs` and `:439` calls it inline inside `#updateDirtyChunks:385` on every dirty cell: `cellWeatherInputs(input.dayPrecipMm / 4, input.dayTMinC, input.dayTMaxC, delta)`. Its return value is read at `:446-449` (`precipMm` → `waterCellTick`) and `:480-486` (`tMinC`/`tMaxC` → `gddTick`). A `src/`-wide grep finds exactly one import and one call, both in `grid-tick.ts`.
- Probe `s03-cell-symbols.ts` confirms the helper is functional: with the same base weather, a hot delta produced `{"precipMm":22,"tMinC":10.5,"tMaxC":25.5}` and a cold delta `{"precipMm":18,"tMinC":9.5,"tMaxC":24.5}`.
- Its sibling `cellDelta` is equally live (`grid-tick.ts:103,429`), as are `waterCellTick:446`, `accumulateQualityTick:497`, `closeDayCell:625` and `qDayRollup:652`.

## What is broken or missing for an AI agent

- The helper being wired does **not** mean its full output is used: `tempDeltaC`'s effect is cancelled downstream (F2) and `driftExposure01` is never read at all (F3), so the agent-visible outcome is narrower than the helper's contract.
- **Other named helpers really are unwired:** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57` (only caller `enforceLOD:75`, itself with no callers outside `lod.ts`), `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200` and `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113` (declarations only). These are published as part of the implemented kernel/LOD contract in `lat.md/spatial-internals.md#Cell kernels`, `#Level of detail` and `#Cell nutrient and spray health` (finding F8).
- No tool exposes `cellWeatherInputs` or a cell's delta; the agent can only infer effects via coarse moisture stats (F5).

## Fix

1. Do not remove or rewire `cellWeatherInputs`; keep it as the single conversion point and make its per-cell temp and drift outputs matter (F2/F3).
2. Wire or delete the actually-unwired helpers (F6/F8), and add `// @lat:`-backed tests that assert each documented helper has a production caller.
3. If `cellWeatherInputs` is intended to be a pure public helper, export it via the public barrel with a doc stating that the tick is its authoritative caller.

## Evidence citations

`src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs:140`; `src/farmbench/engine/spatial/grid-tick.ts:104,429,439,446-449,480-486`; `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57`, `#enforceLOD:69`; `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113`; probe `s03-cell-symbols.ts`. Findings F2/F3/F6/F8 in [findings-and-fixes.md](findings-and-fixes.md).
