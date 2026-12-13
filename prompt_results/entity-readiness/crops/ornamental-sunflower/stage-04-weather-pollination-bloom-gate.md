# Stage 4 — Weather, pollination and the bloom gate

**Stage question:** Is GDD Celsius, does `fs25_boosted` pollination change real output, and is cutting gated on the bloom stage?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| GDD Celsius, base 6.7 / upper 38 / 720 per cut | `sunflower_flowers.json`; `src/farmbench/engine/phenology.ts#gddForDay` | source-verified | confirmed |
| °F scales ×1.8 | `src/farmbench/catalog/crops.ts#assertCanonicalGddUnits` | source-verified | confirmed |
| Bloom-stage cut gate | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` (`stage === 'flowering'`) | source-verified | confirmed |
| Pollination sensitivity for `fs25_boosted` is a real band | `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY` (0.5), `#CROP_POLLINATION` (`sunflower_flowers: [0.5, 0.5]`) | source-verified | confirmed |
| Pollination factor changes yield growth | `#pollinationFactor` → `src/farmbench/engine/agronomy.ts` daily quality input → `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (incremental biological yield × `pollinationFactor`) | source-verified | confirmed |
| Pollination does not change the grade | `evaluateFlowerQuality` has no pollination input | source-verified | **OS-05 (Medium)** |
| Flowering heat reaches quality | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` → `agronomy.ts` thermalQuality | source-verified | confirmed |
| Heat rule for the ornamental | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.sunflower_flowers` (32 °C) | source-verified | confirmed |
| Rain/wind on blooms priced | `applyFlowerHarvestCompletion` passes `rainDamagePct: 0`; no wind term | source-verified | **OS-03 (Medium)** |
| Bloom-stage spray/hive conflict surfaced | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` | source-verified | confirmed |
| Water stress Ky own row | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sunflower_flowers` | source-verified | confirmed |

## Trace

Weather → Celsius GDD → stage flowering → pollination factor from hives and forage weather feeds incremental yield → heat folds into thermal quality → cut gate requires flowering + window + cuts remaining → flower harvest → grade from quality.
