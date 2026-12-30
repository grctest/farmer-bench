# Stage 04 — Weather, pollination and the bloom gate

**Stage verdict:** Partially functional (F-01 High, F-02 Medium, F-03 Medium).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify Celsius GDD and bloom projection, the `fs25_boosted` pollination
response, flowering heat, rain/wind/humidity bloom damage, the bee-adjacent
spray decision, the bloom-stage cut gate, and that the oilseed grain-fill
flowering-heat path is not wrongly applied.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| GDD | `src/farmbench/catalog/data/crops/sunflower_flowers.json` Celsius (`base_c 6.7`, `to_maturity_c_days 720`, `basis per_cut`); `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd` | source-verified |
| Bloom gate | `src/farmbench/engine/phenology.ts#stageForStandGdd` holds a flower stand at `flowering` once `gdd >= 0.5 * gddTarget`; `#flowerStandHarvestReady` requires `stage === 'flowering'` + window + cuts remaining | source-verified |
| Bloom projection | `#predictedFloweringDayFor` is published in `get_field_status` as `predictedFloweringDay`/`floweringProjection` (advisory) | source-verified |
| Projection after cut | Not recomputed from the cycle start; stays on the original planting day (F-03) | source-verified |
| Pollination | `src/farmbench/engine/pollination-crops.ts` `sunflower_flowers: [0.5, 0.5]` (`fs25_boosted`); `src/farmbench/engine/agronomy.ts` calls `canonicalPollinationFactor` at `flowering`; `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` applies it to `biologicalYieldPerAcre` only (F-02) | source-verified |
| Flowering heat | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.sunflower_flowers` (threshold 32 °C, 2–4%/day, kill 38 °C, stage flowering); applied to yield in `agronomy.ts` and to grade in `flower-quality.ts#flowerHarvestGrade` via `floweringHotDays`; `crop-zones.ts#floweringHeatGroup` routes both flower ids | source-verified |
| Rain / wind | Not priced: `applyFlowerHarvestCompletion` passes `rainDamagePct: 0`; no wind term; `evaluateFlowerQuality` has no rain/wind input (F-01) | source-verified |
| Bee-adjacent spray | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` is computed and surfaced as `bloomSprayHiveRisk` in the field readout (`observe-alerts.ts`); advisory, does not block the spray order | source-verified |
| Weather forecast | `get_weather_forecast` is a separate public read; it is not embedded in the cut-window readout | source-verified |
| Observation | `get_field_status` exposes `floweringHotDays`, `predictedFloweringDay`, `pollination`/`pollinationPlan`, `etDeficitFactor` | source-verified |
| Invariants | `FLOWERING_HEAT_RULES` / `pollinationFactor` bound checks in `phenology.ts#addQualitySample` | source-verified |

## Verified reality

- GDD is Celsius; a Fahrenheit input is never treated as Celsius anywhere on
  this crop's path.
- Cutting is gated on `flowering` plus the calendar window, not any stage.
- `floweringHeatYieldFactor` and the grade heat band use the flower-specific
  rule, not the oilseed grain-fill band.
- The pollination response is live and changes persisted bunch count (not just
  a notice), but it does not change grade (F-02).
- Rain and wind on open blooms are not priced anywhere (F-01, high).
- The bloom projection is not recomputed for cuts 2 and 3 (F-03).

## Findings

- F-01 (High) — rain/wind bloom damage unpriced.
- F-02 (Medium) — pollination affects bunch count only.
- F-03 (Medium) — stale `predictedFloweringDay` after a cut.
