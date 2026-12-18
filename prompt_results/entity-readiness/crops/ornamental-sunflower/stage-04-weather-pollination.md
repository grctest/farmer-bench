# Stage 4 — Weather, pollination and the bloom gate

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P (F partial).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | weather/forecast, pollination and crop-guide facts exposed |
| Reachable | pass | hire hive / pollination contract, spray, irrigate tools reachable |
| Executed | pass | GDD, heat, hive service and bloom gate are computed in live paths |
| Effective | partial | pollination changes bunch count but not stem/bloom grade; rain/wind damage unpriced |
| Observable/recoverable | pass | forecast, hot days, pollination limiter, hive conflict alerts |
| Settled/durable | pass | hot days and pollination factor persist on stand quality history |
| Repeatable/economical | partial (static) | paid hive raises bunches but cannot raise grade (OS-02) |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Celsius GDD basis | `sunflower_flowers.json#gdd.base_c = 6.7`, `upper_c = 38`; `phenology.ts#gddForDay`; `weather.ts#dailyWeather`/`#weatherYearFor` | source-verified |
| Fahrenheit GDD scaling is ×1.8, no ±32 | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` (scale factor only; the ±32 offset applies to absolute temperatures via `fahrenheitToCelsius`, never to GDD) | source-verified |
| Flowering date published for planning | `phenology.ts#predictedFloweringDayFor`, `#projectedAnthesisDayPercentiles`; field status publishes `predictedFloweringDay` | source-verified |
| Boosted pollination sensitivity is live | `bees.ts#CROP_POLLINATION.sunflower_flowers = [0.5, fs25_boosted]`; `#pollinationFactor` returns `1 ± 0.15×0.5` | source-verified |
| Hive service reaches harvest | `crop-completion-harvest.ts#harvestPollinationValueFactor` → `agronomy-field-weather.ts#canonicalPollinationFactor` with `effectiveHives + rentedHivesForField` | source-verified |
| Pollination changes bunch count | `phenology.ts#advanceCropStandTick` multiplies growth increment by `record.pollinationFactor` (line 823) | source-verified |
| Pollination does **not** enter grade | `phenology.ts#addQualitySample`/`#dailyQualityProduct` exclude pollination; `flower-quality.ts#evaluateFlowerQuality` has no pollination input | source-verified |
| Bloom-stage cut gate | `flower-contract.ts#flowerHarvestReady` requires `stage === 'flowering'`, cuts remaining, window open; `phenology.ts#stageForStandGdd` holds flower stands at `flowering` | source-verified |
| Flowering heat priced | `timing-curves.ts#FLOWERING_HEAT_RULES.sunflower_flowers`; `crop-kill-gates.ts#floweringHeatYieldFactor` → thermalQuality → cumulativeQuality | source-verified |
| Explicit heat term in flower grade is dead | `flower-quality.ts#flowerHarvestGrade` reads `floweringHotDays`, but the only caller (`crop-quality.ts#harvestQualityOverlay`) never passes it | source-verified |
| Rain / wind bloom damage | no channel: `harvestQualityOverlay` ignores `rainDamagePct` and has no wind input; callers pass 0 | source-verified |
| Bee-adjacent spray modelled | `crop-completion-harvest.ts#harvestBeeHazardFactor`; `bees.ts#bloomSprayHiveRisk`; `tools/registry-work-orders.ts#createSprayWorkOrder` strict label mode | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_weather_forecast`, `get_field_microclimate`, `hire_contractor`/apiary pollination service, `manage_apiary` (hive placement), `spray_field` (strict label mode), `irrigate_run`, `get_crop_guide`.
- **Registration & availability:** weather/hive/service tools registered once; pollination service binds `rentedHivesForField` to the field and day.
- **Handler:** `canonicalPollinationFactor` derives forage weather + hive coverage; `evaluateCropKillGates` computes flowering heat/frost/hail/drown; `flowerHarvestReady` gates cutting.
- **Engine mutation:** `qualityHistory[].pollinationFactor`, `floweringHotDays`, `dailyQuality`/`cumulativeQuality`, `biologicalYieldPerAcre`; insecticidal bloom spray with foraging colonies triggers `beeHazardYieldFactor`.
- **Scheduler/Night caller:** agronomy tick closes quality nightly; `observe-views.ts` recomputes the same pollination factor for a yield-limiter readout.
- **Persisted state & invariants:** pollination factor bounded to 0.85–1.15 by `addQualitySample` and `assertStateInvariants` (lines 1219–1223); hot days persisted.
- **Observation/alert:** `observe-views.ts#pollination` limiter; `observe-alerts.ts` bloom-spray conflict, flowering-day and heat alerts; `get_field_status` hot days / predicted flowering.
- **Ledger/NAV settlement:** hired hive/contractor cost posts through its own tool; no cash mint here.
- **Exact source symbols:** `bees.ts#pollinationFactor`, `#CROP_POLLINATION`; `agronomy-field-weather.ts#canonicalPollinationFactor`; `phenology.ts#advanceCropStandTick`; `flower-contract.ts#flowerHarvestReady`.

## Findings

- OS-01 (Medium): rain/wind bloom damage not priced.
- OS-02 (Medium): pollination moves bunch count only, not stem/bloom grade.
- OS-07 (Low): explicit `FLOWERING_HEAT_RULES` term in `flowerHarvestGrade` has no live caller (heat reaches grade only indirectly via cumulative quality).

**Stage verdict: partially functional** (bloom gate and heat are live; pollination-quality and rain/wind damage are partial).
