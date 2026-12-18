# Stage 2 - Site and soil: best and worst ground

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crops.md#Soil` and `lat.md/land-water.md` make soil physics the single truth for water,
temperature, pH, compaction, trafficability and nutrients; `lat.md/crop-operations.md#Harvest
losses and field history` puts rotation memory on the same path.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Soil state | Texture-derived water, nutrients, pH, compaction | `src/farmbench/engine/soil.ts#createSoil`, `#updateSoilWithFlux` | source-verified |
| pH sufficiency | Multiplied into the daily nutrient quality channel | `#phQualityFactor` via `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Trafficability | Frozen <2 C or ~95% field capacity blocks work | `src/farmbench/engine/soil.ts#isTrafficable`; reason read at planting via `#soilTrafficabilityReason` |
| Compaction | Planter pass uplift + 20% quality drag in the tick; 0.85 plow-skip penalty | `#compactionUplift`, `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, agronomy physical quality |
| Stone load | Bruise dockage on stone-sensitive lifts; soybean is not in the root-crop sensitive set, so a soybean combine pays only rock-ingestion repair | `src/farmbench/engine/soil.ts#stoneBruiseDockagePct`, `#isStoneSensitiveCrop`; `src/farmbench/engine/harvest.ts#rockIngestionOutcome` |
| Drainage | Tile system reopens a wet field and cuts waterlogging | `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor`, `#tileReopensField`, `#drainageTrafficabilityGain` |
| Per-field weather | Id-hashed microclimate and hail swath | `src/farmbench/engine/weather.ts#fieldWeatherProfileForField`, `#hailDamageForField`, `#hailSwathIntensity` |
| Rotation quality | Legume predecessor +2%; consecutive soybean pathogen pressure | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationPathogenPressure` (soybean interval 1) |
| Legume N credit | Banked on the soybean field at harvest (40 lb/ac), not a generic oilseed bonus | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (soybean guard); `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` |
| Zoned credit | Same credit on the zone path | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` |
| Grading factors | Compaction, lime staleness, saturation at harvest | `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`, `#limeStaleStatus` |
| Opening ground | Two strips, yield potential 108-120% and 92-80% | `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` | source-verified |

## Evidence matrix

| Gate | Result |
|---|---|
| Best/worst ground read before commitment | `get_field_status` publishes zones, pH, lime advice, water budget, irrigation window, trafficability-derived decisions; soil class multipliers are applied at planting |
| Multipliers reach the crop decision path | Yes - pH into nutrient quality, class into yield potential, compaction into physical quality, drainage into waterlogging |
| +2% rotation quality is real | Yes - applied daily through `managementQuality` in the agronomy tick; canola is the only excluded successor |
| Consecutive soybean raises pathogen pressure | Yes - interval 1, last two records, pressure capped at 1 -> up to -8% on the quality factor |
| Legume credit reaches fertility | Yes - added to the field's N pool at harvest with nitrate/ammonium re-split; next crop draws it |
| Pollination-adjacent spray concern shown | `bloomSprayHiveRisk` is published in field status and field decisions while flowering; harvest bee hazard prices an insecticide at bloom |

## Findings

- **SOY-13 (Low)** - `siloHeatingRiskLots` has no production caller (only tests); the per-lot
  `siloHeatingRisk` inside the Night shrink is live.
- Nuance: `rotationPathogenPressure` itself returns pressure (0..1); the documented +2% is
  granted by `refinedRotationQualityFactor`. Both are live, but the +2% is not the product of
  `rotationPathogenPressure`.

## Verdict

Supported. Soil best/worst ground is priced on the crop path, and the legume quality bonus and
N credit are consumed by real code rather than catalog text alone.
