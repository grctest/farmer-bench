# Stage 04 — Weather, pollination and the bloom gate (`sunflower_flowers`)

## Stage question
Is GDD Celsius (Fahrenheit ×1.8, never ±32), does `predictedFloweringDayFor` publish a plan-around date, does the `fs25_boosted` pollination response actually change bloom/stem quality (not just a notice), and is cutting gated on the bloom stage rather than any stage? Is the oilseed grain-fill path wrongly applied?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | weather + status tools |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | `gddForDay` in Night tick |
| Effective | Pass (pollination) | source-verified | `pollinationFactor` feeds stand quality |
| Observable & recoverable | Pass | source-verified | predicted bloom, pollination status |
| Settled & durable | Pass | source-verified | persisted on stand |
| Repeatable & economical | Partial | source-verified | economics stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Celsius GDD formula | `src/farmbench/engine/phenology.ts:439-462` | source-verified | true |
| Fahrenheit degree-days ×1.8 no offset | `src/farmbench/core/units.ts:168-176` | source-verified | true |
| Bloom-stage hold for flower stands | `src/farmbench/engine/phenology.ts:588-607,678-694` | source-verified | true |
| Cut gate requires `flowering` | `src/farmbench/engine/flower-contract.ts:130-142`; `phenology.ts:335-345` | source-verified | true |
| `fs25_boosted` sensitivity = 0.5 | `src/farmbench/engine/bees.ts:604-609,646` | source-verified | true |
| Pollination factor is live in the daily tick | `src/farmbench/engine/agronomy.ts:2047`; `bees.ts:690-720`; aggregated at `phenology.ts:711-712` | source-verified | true |
| Pollination status observable | `src/farmbench/engine/observe-alerts.ts:2934,3051` | source-verified | true |
| Flowering-heat rule (32 C) | `src/farmbench/engine/timing-curves.ts:689-694` defined, but `floweringHotDays` is never passed by the only `evaluateFlowerQuality` caller (`crop-quality.ts:872-884`) | source-verified | dead input (NEW-01) |
| Rain/wind bloom damage reaches grade | `crop-completion.ts:1440-1443` passes `rainDamagePct:0`; flower branch `crop-quality.ts:875-884` ignores rain | source-verified | gap (Medium, OS-RAIN-01) |
| Oilseed grain-fill not applied to flower | flower branch returns before grain-fill logic (`crop-quality.ts:875-905`); stage held at flowering (`phenology.ts:678-694`) | source-verified | true |

## End-to-end trace
Night → `dailyWeather` → `gddForDay(6.7, 38, ...)` → `advanceCropStandTick` → `stageForStandGdd` (pins flowering) → quality sample includes `pollinationFactor` (from hives × forage weather, `bees.ts:690`) → `cumulativeQuality` → harvest grade (`flower-quality.ts:55`). Cut booking: `flowerStandHarvestReady`.

## Source-verified specifics
- Pollination is not cosmetic: `pollinationFactor` multiplies into the daily quality product that becomes `cumulativeQuality`, which drives florist grade. `sunflower_flowers` uses the `fs25_boosted` 0.5 sensitivity and 0.5 hives/ac.
- Cutting before the bloom stage is refused (`CROP_NOT_MATURE`), so the oilseed grain-fill stage is never the cut trigger.

## Gaps
- OS-RAIN-01: rain and wind damage to open blooms/long stems is not in the grade.
