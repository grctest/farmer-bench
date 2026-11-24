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

## Climate regimes

Multi-year climate regimes shift baseline weather and are catalog-backed for realism.

[[src/farmbench/engine/weather.ts#climateRegimeForYear]] selects a regime and [[src/farmbench/engine/weather.ts#advanceClimateState]] advances it. [[src/farmbench/engine/weather.ts#createClimateSystem]] runs the climate tick, [[src/farmbench/engine/weather.ts#applyClimateRegime]] and [[src/farmbench/engine/weather.ts#climateRegimeSequence]] apply regime shifts, [[src/farmbench/engine/weather.ts#weatherYear]] maps run days to climate years, and [[src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS]] with [[src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule]] and [[src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters]] schedule multi-hazard campaigns, [[src/farmbench/engine/automation.ts#runNightAutomations]] executes standing Night rules (irrigation timer proposes a work order when moisture is below the rule threshold), while [[src/farmbench/catalog/climate.ts#loadClimateCatalog]] loads regimes. Agents read the active regime, bounded history, and catalog definition through `get_climate` in [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]].

## Work windows

Seeded smoke and lightning day flags are cached in a default-enabled seam and exposed as a consolidated work-window read.

[[src/farmbench/engine/work-windows.ts#workWindowForDay]] derives flags on the isolated `weather.ops` stream; [[src/farmbench/engine/work-windows.ts#advanceWorkWindowNight]] caches them, and [[src/farmbench/engine/work-windows.ts#assessWorkWindow]] combines smoke, lightning and field trafficability into spray/harvest/outdoor statuses. [[src/farmbench/engine/work-windows.ts#workWindowAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]] and the `manage_work_windows` tool is in [[src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries]]. Trafficability has two gates in [[src/farmbench/engine/soil.ts#isTrafficable]]: frozen ground below 2 °C and a ~95% field-capacity wet threshold; in the shipped seed profiles non-trafficable days are freeze-driven because the wet threshold is rarely reached.
