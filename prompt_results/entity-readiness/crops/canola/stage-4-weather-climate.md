# Stage 4 — Weather and climate: good and bad

Checks the 5/30/1100 Celsius GDD basis, spring-establishment crusting, flowering heat, water/humidity pollination gates and bee-adjacent spray for canola.

## Persona question

Does a cool spring establish the tiny seed, does flowering heat actually cut canola yield, and does hive density plus foraging weather change seed set at bloom?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| GDD canonical Celsius; °F-days scale ×1.8, no ±32 | source-verified | `catalog/crops.ts#assertCanonicalGddUnits:54`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY:171`, `#fahrenheitDaysToCelsiusDays:174` | Pass |
| GDD accumulates at base 5, upper 30, target 1100; vernalization irrelevant for spring type | source-verified | `canola.json:4-10`; `phenology.ts#gddForDay:254`, `#stageForGdd:280`, `#effectiveGddForDay:709`; `crop-completion.ts:640-650` | Pass |
| `predictedFloweringDayFor` publishes a plan-able date | source-verified | `phenology.ts#predictedFloweringDayFor:13-33` (`CALIBRATED_DAILY_GDD=12` :10, returns plantingDay+1100/12≈+92) vs flowering stage 0.5–0.7 of target (`stageForGdd:290-291`) | Partial (CAN-08) |
| Crusting in 48 h heavy rain cuts emergence, especially small seed | source-verified | `timing-curves.ts#crustingEmergenceLossFraction:363`; `crop-zones.ts:1275-1303` computes `crustLossFraction`/`crustEmergenceFactor` | **Fail for canola (CAN-04)** — factor stays 1 without target population |
| Flowering heat (`floweringHeatYieldFactor`) prices heat at bloom | source-verified | `timing-curves.ts#floweringHeatYieldFactor:476`; `agronomy.ts:1116-1131,1308` | **Fail for canola (CAN-06)** — `crop-zones.ts#floweringHeatGroup:1192-1214` returns undefined for canola |
| Waterlogging / drought / hail / frost reach stand | source-verified | `yield.ts#waterloggingStressFactor:138`, `#hailDamageFactor:385`; `agronomy.ts:1110-1236` (frost/drown/hail/drought kill) | Pass |
| `fs25_boosted` hive density and foraging weather change seed set | source-verified | `engine/bees.ts#CROP_POLLINATION:457` (canola 0.5 hives/ac, 0.7), `#pollinationFactor:498`; `agronomy-field-weather.ts#canonicalPollinationFactor:8`; `agronomy.ts:656-661,722-733,1330`; `crop-completion.ts:1124-1146` | Pass |
| Flowering rain, wind, humidity reach a real pollination gate | source-verified | `canonicalPollinationFactor` forage weather (temp/rain/wind) at `:20-24`; `agronomy.ts#pollinationForageWeather:166` | Pass |
| Bee-adjacent spray modeled where hives present | source-verified | `crop-quality.ts#beeHazardYieldFactor:841`; `crop-completion.ts:1092-1106` | Pass |
| Header crop scope covers canola at harvest | source-verified | `catalog/data/equipment.json:676-683` (`grain_header_20ft`), starting fleet `:907` | Pass |

## Full trace

- **Public tool/action + schema:** `get_forecast`, `get_climate`, `get_field_status`, `get_replant_advice`, `manage_bees action=offers|place`, `spray_field`/`manage_spray` (bee-hazard ticket). Fallback schema keys include `tMinC`, `tMaxC`, `windMs`, `precipMm`, `blooming`, `hiveCount`, `heatFactor`.
- **Registration/availability:** climate system registered in `systems.ts:161`; weather tools `observability`/`advanced-systems`/apiary groups; `TOOL_REGISTRY` duplicate guard holds.
- **Handler:** `predictedFloweringDayFor` called by `createCropStand` (`phenology.ts:227`); pollination computed per tick (`agronomy.ts:722`) and again at harvest (`crop-completion.ts:1129`); heat killed/harmed only when `floweringHeatGroup(cropId)` exists (`agronomy.ts:1116-1132`).
- **Engine mutation:** daily quality product folds pollination (multiplier can exceed 1) and thermal quality into `stand.cumulativeQuality`/`biologicalYieldPerAcre` (`phenology.ts#advanceCropStandTick:321`); crust factor caps physical quality (`agronomy.ts:1096`).
- **Scheduler/Night caller:** `createAgronomySystem` (`systems.ts:178`), `runTick` (`tick.ts:80`); weather events via `createEventSystem` (`systems.ts:163`).
- **Persisted state + invariants:** `stand.gddAccrued`, `stage`, `floweringHotDays`, `crustLossPct`, `emergedPlantsPerAcre`, `predictedFloweringDay`; `state/invariants.ts:663-686` bounds `pollinationFactorSum` to [0.85,1.15]×ticks and per-record factor to [0.85,1.15].
- **Observation/alert:** `get_field_status` publishes `floweringHotDays`, `crustLossPct`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `hailDamagePct`, `frostDamagePct` (`observability.ts:295-305`); `manage_bees` offers project the true 0.5–0.7 bloom window (`registry-apiary-contracts.ts:78-83`).
- **Ledger/NAV settlement:** pollination and heat reach `settledValueFactor` and realised yield → lot value → NAV.
- **Exact symbols:** `phenology.ts:10,13,227,254,280,414,709`; `timing-curves.ts:363,476,514`; `crop-zones.ts:1192`; `bees.ts:457,481,498`; `agronomy-field-weather.ts:8`; `agronomy.ts:166,656,722,1116,1308`; `crop-completion.ts:1092,1124`; `core/units.ts:171`; `catalog/crops.ts:54`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Weather/forecast/hive/spray tools registered with full argument schemas. |
| Reachable | Pass | Phase and state prerequisites ordinary. |
| Executed | Pass | GDD, pollination and weather mutate persisted stand state. |
| Effective | **Fail** | Flowering heat and crust emergence are effectively inert for canola (CAN-04, CAN-06). |
| Observable/recoverable | Partial | Many weather fields published; flowering date is miscalibrated (CAN-08). |
| Settled/durable | Pass | Effects persist in stand and lot. |
| Repeatable/economical | Partial | Pollination boost repeats and is priced; heat/crust do not. |

## Stage verdict

- Technical support: **Partial** — pollination is genuinely live; flowering heat/crusting and the flowering-date forecast are not.
- Economic viability: **Not verifiable** — paid-hive yield-up cannot be asserted from source alone.
