# 4 — Sensitivity product

`q_day` is the product of channel means raised to default sensitivities, not an arithmetic blend.

- `[SOURCE]` `src/farmbench/engine/spatial/kernels.ts#closeDayCell:271-303`: per channel, `mean = sum/weight` (thermal uses GDD weight or unweighted fallback), then `qDay *= clampQuality(mean) ** sensitivity`; non-finite results become 0. `DEFAULT_SENSITIVITIES:306-313` = `{water:0.25, nutrient:0.2, thermal:0.2, pest:0.15, physical:0.1, management:0.1}` — sums to 1 `[PROBE]`. `closeNightChunks:761-765` passes these defaults.
- `[PROBE]` Inputs `{water:1, nutrient:0.8, thermal:0(unweighted 0.8), pest:0.9, physical:1, management:1}`, `plain:4`, `thermal:0`, `thermalCount:4` → product `0.225067289061092`; the arithmetic weighted blend of the same channel values is `0.745`; `prod !== arithmetic` true. This is a direct runtime demonstration of the product contract.
- `[SOURCE]` `lat.md/spatial-internals.md#Cell kernels:11` documents `q_day = prod Q_c^s_c` with sensitivities summing to one; the probe confirms both parts. `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1196` also uses a geometric blend but with equal 1/6 defaults in the diagnostic path (stage 7).

**Works:** product arithmetic is live and runtime-verified. **Broken for an agent:** sensitivities are not published in observation, so an agent cannot attribute a low q_day to a channel. **Fix:** include per-channel means and `DEFAULT_SENSITIVITIES` in `GridFieldStats`/`get_grid_status`.
