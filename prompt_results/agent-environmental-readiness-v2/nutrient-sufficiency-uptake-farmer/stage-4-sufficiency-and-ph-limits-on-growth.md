# Stage 4 — Sufficiency and pH limits on growth

**Verdict: FUNCTIONAL — suboptimal pools and pH really reduce growth, but the agent cannot see the limiting factor.**

- `src/farmbench/engine/crop-nutrients.ts:266-270` computes per-nutrient sufficiency via `soil.ts#nutrientSufficiency:751-761` (N uses `nitrogenStressFactor`), and `:303-319` combines the **Liebig minimum** of N/P/K sufficiency with burn factors and `nitrogenFruitSetFactor` into `nutrientQuality`.
- `src/farmbench/engine/agronomy.ts:1508-1510` multiplies that by `soil.ts#phQualityFactor:690-697` (1.0 at pH 6-7, floor 0.7 outside) and passes it as the stand's `nutrientQuality`, which accumulates into `cumulativeQuality` and thus graded harvest value.
- Single-writer comment at `crop-nutrients.ts:263-265` confirms the nitrogen channel is not double-multiplied downstream.
- **Finding:** although the live computation is physiological, `get_nutrient_status` publishes only crude "adequate/excessive" strings (`observability.ts:2371-2377`), so the agent cannot tell whether N, P, K or pH is limiting. `nutrientUptakeProfile` (`nutrient-demand.ts:712`) would answer this but has no tool caller.
- **Fix:** have `get_nutrient_status` call `nutrientUptakeProfile` with the stand's GDD state and return the rows plus `limitingNutrient` and `phQuality`.

Design intent: `lat.md/crops.md#Nutrients and fertilizer` ("P/K sufficiency uses Liebig min"); `lat.md/nutrient-herd-detail.md#Uptake shapes`.
