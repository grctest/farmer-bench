# Weather and climate

Daily weather, forecasts, field microclimate, hail, and multi-year climate regimes drive agronomic risk.

Weather is the largest exogenous input: it gates fieldwork, shapes yield, and interacts with pests and spray. See [[crops#Crop development]] and [[precision-agronomy#Pest pressure]].

## Daily weather

Seeded daily weather produces temperature, precipitation, humidity, wind, and degree days.

[[src/farmbench/engine/weather.ts#DailyWeather]] is the daily record and [[src/farmbench/engine/weather.ts#dailyWeather]] generates it by seed and day. [[src/farmbench/engine/weather.ts#relativeHumidityForDay]] derives humidity, and [[src/farmbench/engine/weather.ts#weatherMonthForRunDay]] maps the run calendar to weather months. [[src/farmbench/engine/weather.ts#weatherForRunDay]] is the day lookup, [[src/farmbench/engine/weather.ts#validateDailyWeather]] rejects out-of-range values, and [[src/farmbench/engine/weather.ts#NEUTRAL_RELATIVE_HUMIDITY_PCT]] is the drydown reference checked by [[src/farmbench/engine/weather.ts#validateRelativeHumidityPct]]. The calibrated Ames anchor, seasonal wet/dry Markov transitions and precipitation Gamma bands in [[src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR]], [[src/farmbench/engine/calibrated-weather.ts#WET_DRY_MARKOV]] and [[src/farmbench/engine/calibrated-weather.ts#PRECIPITATION_GAMMA]] now drive the live generator, with whiplash suppression by [[src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence]]; year zero reports a real regime instead of `neutral`.

## Forecasts

Forecasts carry intervals and confidence so agents can plan under uncertainty.

[[src/farmbench/engine/weather.ts#ForecastInterval]] and [[src/farmbench/engine/weather.ts#WeatherForecast]] define forecast shape, while [[src/farmbench/engine/weather.ts#forecastWeather]] and [[src/farmbench/engine/weather.ts#forecastWeatherWithConfidence]] generate skill-limited outlooks.

## Field weather

Fields see local variation: hail swaths, drift exposure, and per-cell weather inputs.

[[src/farmbench/engine/weather.ts#fieldWeather]] derives field conditions, and [[src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay]] plus [[src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs]] apply spatial effects. Hail and drift damage feed crop and spray outcomes. [[src/farmbench/engine/weather.ts#fieldLocationFromId]] assigns a stable position, [[src/farmbench/engine/weather.ts#hailSwathIntensity]] and [[src/farmbench/engine/weather.ts#hailDamageForField]] price a swath, [[src/farmbench/engine/weather.ts#frostHarvestGate]] gates frost-sensitive work, and [[src/farmbench/engine/weather.ts#driftSetbackDistanceM]] with [[src/farmbench/engine/weather.ts#driftDepositionFactor]] model downwind drift. Convective rain correlation decays as exp(-d/8.5 km) via [[src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation]], with countywide temperature/solar thresholds in [[src/farmbench/engine/calibrated-weather.ts#SPATIAL_WEATHER_CORRELATION]].

### Per-field weather and soil settlement

[[src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil]] derives a field's local weather, frost exposure, drainage and soil-water state for one agronomy tick, and returns the values the rest of the tick consumes.

This is the field-level bridge between the regional daily weather of [[weather#Daily weather]] and soil, drainage and pest outcomes. It resolves a microclimate with [[src/farmbench/engine/weather.ts#fieldWeatherProfileForField]] and local conditions with [[src/farmbench/engine/weather.ts#weatherForField]], then computes a frost floor clamped to `[-5.5, -0.5] °C` from `-2.2 + frostExposureC` via [[src/farmbench/engine/weather.ts#frostPocketOffsetForProfile]]. Slope is inferred from soil class (C = 6%, B = 3%, otherwise 1%), and a field counts as managed when it has a crop stand, residue or erosion-loss record.

Tile-drain hazards are resolved here: when a tile is installed, intact and has no pending repair, [[src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability]] (rain suppressed to zero under drought) is rolled on the `weather` stream with [[src/farmbench/core/rng.ts#uniform]]; a blowout is applied via [[src/farmbench/engine/tile-drainage.ts#applyTileBlowout]], emits a single `TILE_BLOWOUT` notice, and queues a `repair_tile` work order built with [[src/farmbench/engine/physics.ts#planOperation]] and [[src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder]]. At night, an irrigated field that is unwinterised and freezing can burst: [[src/farmbench/engine/water-rights.ts#winterisationStatus]] and [[src/farmbench/engine/water-rights.ts#burstPipeOutcome]] decide, and a failed pipe appends a [[src/farmbench/engine/water-rights.ts#BurstRepairRecord]] plus a once-per-field-year `BURST_PIPE` notice for [[crop-operations#Agronomy charge settlement]] to price.

Weather reaches soil at quarter-day scale: precipitation and `et0` are divided by four (with `et0` raised 1.5x under drought), and [[src/farmbench/engine/soil.ts#updateSoilWithFlux]] is the sole writer of tile drainage to soil water — [[src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater]] supplies the depth and a one-time `DRAINAGE_NIGHT` notice reports it. [[src/farmbench/engine/water-operations.ts#controlledDrainageRetention]] modulates drainage, and P/K runoff is charged only for managed fields via [[src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa]] and [[src/farmbench/engine/soil.ts#applyNutrientFlux]]. Pond depth uses [[src/farmbench/engine/tile-drainage.ts#pondDepthMmForField]] and [[src/farmbench/engine/soil.ts#infiltrationCapacityMm]]. Tillage residue is settled by [[src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement]] and feeds the cover fraction.

The companion [[src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor]] is the shared pollination timing path: it sanitises non-finite weather inputs to zero, derives forage weather with [[src/farmbench/engine/bees.ts#forageWeatherFactor]] and crop benefit with [[src/farmbench/engine/bees.ts#pollinationFactor]]. Both the flowering-stage tick and harvest completion call it with the same effective hive count and field weather, so a placed hive yields identical realised service at either gate, as covered in [[livestock#Apiary]].

## Climate regimes

Multi-year climate regimes shift baseline weather and are catalog-backed for realism.

[[src/farmbench/engine/weather.ts#climateRegimeForYear]] selects a regime and [[src/farmbench/engine/weather.ts#advanceClimateState]] advances it. [[src/farmbench/engine/weather.ts#createClimateSystem]] is the single catalog-aware regime authority: [[src/farmbench/engine/agronomy.ts#createAgronomySystem]] consumes the persisted regime instead of resolving a second one. [[src/farmbench/engine/weather.ts#applyClimateRegime]] and [[src/farmbench/engine/weather.ts#climateRegimeSequence]] apply regime shifts, [[src/farmbench/engine/weather.ts#weatherYear]] maps run days to climate years, and [[src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS]] with [[src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule]] and [[src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters]] schedule multi-hazard campaigns, [[src/farmbench/engine/automation.ts#runNightAutomations]] executes standing Night rules (irrigation timer proposes a work order when moisture is below the rule threshold), while [[src/farmbench/catalog/climate.ts#loadClimateCatalog]] loads regimes. Agents read the active regime, bounded history, and catalog definition through `get_climate` in [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]]. Catalog bands in [[src/farmbench/catalog/data/climate/regimes.json]] give neutral 0.50, drought 0.12, wet 0.10, heat 0.08, cool 0.06 and variable 0.04 of the annual draw; cool stays coherent because it maps to the normal wet/dry label, and variable deliberately resolves to neutral. The stored `growing_season_shift_days` now reaches thermal time through [[src/farmbench/engine/agronomy.ts#quarterlyCropGdd]] and [[src/farmbench/engine/phenology.ts#gddForDay]] as a bounded ±1% GDD per shifted day.

## Seed and rate authority

The run seed is published once on run config so metered settlement and auction quotes share the engine RNG; the hash fallback remains for older states.

[[src/farmbench/engine/facade.ts#createRun]] publishes the authoritative seed through [[src/farmbench/engine/run-config.ts#publishWeatherSeed]]; `createSession`, scripted runs and lifecycle drivers inherit it because they all create runs there. [[src/farmbench/engine/diversified-enterprises.ts#energyWeatherSeedForState]] prefers the published seed and falls back to a stable hash of regime and field ids. Iowa-plausible annual rates in [[src/farmbench/catalog/data/events/events.json]]: storm 0.35, damaging wind 0.18, derecho 0.057 (1-in-17.5 calibrated band), hail 0.20 (farm-scale share of the 1-in-3 severe-swath band), flood 0.08 (1-in-12.5), blizzard 0.25 (1-in-4), severe drought 0.10 (1-in-10), heat dome 0.1667 (1-in-6), wildfire smoke 0.12, replant squeeze 0.12 and grid outage 0.20. No shipped event has probability zero. Wildfire smoke is realised by the catalog event and raises the cached work-window smoke index via [[src/farmbench/engine/events.ts#WILDFIRE_SMOKE_INDEX]].

## Work windows

Seeded smoke and lightning day flags are cached in a default-enabled seam and exposed as a consolidated work-window read.

[[src/farmbench/engine/work-windows.ts#workWindowForDay]] derives flags on the isolated `weather.ops` stream; [[src/farmbench/engine/work-windows.ts#advanceWorkWindowNight]] caches them, and [[src/farmbench/engine/work-windows.ts#assessWorkWindow]] combines smoke, lightning and field trafficability into spray/harvest/outdoor statuses. [[src/farmbench/engine/work-windows.ts#workWindowAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]] and the `manage_work_windows` tool is in [[src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries]]. Trafficability has two gates in [[src/farmbench/engine/soil.ts#isTrafficable]]: frozen ground below 2 °C and a ~95% field-capacity wet threshold; in the shipped seed profiles non-trafficable days are freeze-driven because the wet threshold is rarely reached.
