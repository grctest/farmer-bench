# Stage 2 — Site and soil: best and worst ground

Verdict: **Partially functional (source-verified)** — the decision path reads the soil gates, but no pumpkin-specific soil-quality readout beyond the shared field status was added; apiary exposure is visible only as a boolean risk.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_field_status`, `get_crop_guide`, `plant_field`, `scout_field`, `soil_test` |
| Reachable | PASS | read-only status, no hidden prerequisites |
| Executed | PASS | `src/farmbench/engine/crop-completion.ts` calls `soilClassYieldMultiplier(field.soilClass)`; agronomy computes `phQualityFactor(soil.ph)` each tick |
| Effective | PASS | soil class, pH, compaction, trafficability, stone load and microclimate reach yield/grade; rotation interval 2 is wired via `ROTATION_INTERVAL_YEARS.pumpkin = 2` (`crop-quality.ts`) |
| Observable | PARTIAL | `isTrafficable`/`soilTrafficabilityReason`, pH, compaction, stone load, frost-pocket offset and per-field weather are published; no downwind-apiary distance is exposed (only a boolean `bloomSprayHiveRisk` plus apiary placement) |
| Settled | PASS | soil state persists; rotation history via `field-history.ts`, legume credit at harvest |
| Repeatable | PASS | history and soil state survive rollover (`field.history` bounded to 4 seasons) |

## Complete trace

- Soil class: `soilClassYieldMultiplier(field.soilClass)` in `crop-completion.ts` → `yieldPotential`; also zoned `crop-zones.ts`.
- pH: `phQualityFactor(cropNutrients.soil.ph)` in `agronomy.ts` (lines ~2052 field, ~2343 zone) → daily quality; lime staleness via `limeStaleStatus` / `limeStalenessYieldFactor` in `soil-grading.ts`.
- Compaction: `compactionAfterPass` on tillage pass (`crop-completion.ts`); `plowRequiredNext` penalty 0.85.
- Trafficability: `isTrafficable` blocks planting/harvest/spray with `FIELD_NOT_TRAFFICABLE` (`harvest-gates.ts`, planting gate), `soilTrafficabilityReason` explains.
- Stone penalty: `soil-grading.ts#FRUIT_STONE_SENSITIVE_CROPS` includes `pumpkin`, `stoneDockageSensitivityForCrop = 0.6`, `STONE_CEILING_BY_CROP.pumpkin = 1`, `stoneBruiseDockagePct` applied in settlement. `observe-alerts.ts` emits a `handling_risk` alert for pumpkin/potato when `stoneLoad > 0`.
- Microclimate: `weather.ts#microclimateForIdentity`, `fieldWeather`, `hailSwath*`; `fieldWeather` gives per-field temperature/rain.
- Rotation: `ROTATION_INTERVAL_YEARS` (`crop-quality.ts:1792`) — `pumpkin: 2`; `field-history.ts#rotationAcceptance` penalises / warns; `rotationPenaltyForFieldZone`, `zonedRotationPenaltyFactor` → `managementQuality`.
- Legume N credit: `soil.ts#residueFateNitrogenCreditKgHa` and cover/alfalfa credits feed the following crop in `crop-completion-harvest.ts` (`creditKgHa` split half nitrate / half ammonium).
- Apiary: `bees.ts#bloomSprayHiveRisk` is consumed in `tools/work-order-label-checks.ts`, `registry/observability.ts` (field `pollinationDeficit` / `bloomSprayHiveRisk`) and `observe-alerts.ts` bloom-drift alert. It is a boolean, not a physical downwind distance; `driftSetbackDistanceM` covers label buffer only.

## Outstanding

- No pumpkin-specific before-commit "this field is the best/worst ground" score; the agent must read the raw soil fields.
- See M-02 (stage 4): there is no pest profile, so several soil/weather risk alerts never fire for pumpkin.
