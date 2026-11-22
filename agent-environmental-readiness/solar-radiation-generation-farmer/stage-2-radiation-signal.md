# Stage 2 — Radiation signal

This stage asks whether sunlight actually varies by day and whether the forecast is usable. The signal exists and is physically shaped, but it is a **closed-form seasonal curve**: `solarMj` depends only on the run day, not on the seed, climate regime, cloudiness, or precipitation. It is forecastable with confidence intervals and surfaced through `get_weather_forecast`, yet no downstream consumer turns it into energy, so it is an advisory reading only.

## What works

- `DailyWeather` declares `readonly solarMj: number` (`src/farmbench/engine/weather.ts:24,30`) and `dailyWeather(seed, day)` produces it at `:103,128,139`. The formula `Math.max(2, 8 + 12 * Math.sin((day / 365) * Math.PI))` gives a smooth annual cycle from ~8 MJ in winter to ~20 MJ at mid-year — so **sunlight genuinely varies by day**, which the persona can observe. [[lat.md/weather#Daily weather]]
- `weatherMonthForRunDay` / `weatherForRunDay` map the 365-day calendar into the weather record, and `validateDailyWeather` checks the generated values (`weather.ts:210` lists `solar radiation` among validated fields), so the reading is range-checked rather than arbitrary. [[lat.md/weather#Daily weather]]
- `forecastWeather` (`:233-277`) adds a seeded normal-noise perturbation to the point solar (`solarMj: Math.max(1, Math.round((truth.solarMj + tNoise * 0.3) * 10) / 10)` at `:277`), and `forecastWeatherWithConfidence` (`:289-308`) emits a central-80% `solarMj` interval (`forecastInterval(point.solarMj, temperatureSd * 0.3, 1)`). [[lat.md/weather#Forecasts]]
- The forecast is reachable: `get_weather_forecast` is registered at `src/farmbench/tools/registry/observe.ts:412` and assembles up to seven daily forecasts with sensor-tightened intervals (`observe.ts:445-481`). The solar interval is narrowed when a weather sensor is installed (`observe.ts:481`). [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- **F-02 — solar is seed-invariant, so "radiation years" do not exist.** The formula at `weather.ts:128` takes only `day`. Changing `--seed` leaves every day's `solarMj` bit-identical, and `climateRegimeForYear` / `advanceClimateState` (`weather.ts`, [[lat.md/weather#Climate regimes]]) never touch it. A stage-7 test that rewards high-radiation years and punishes low ones cannot be constructed: there is no high- or low-radiation year to draw. The prompt's profit check ("does a fixed-seed 365-day year reward high-radiation years and punish low ones") is therefore unfalsifiable in the current world.
- **F-01 — the signal is advisory only.** A `grep` for `.solarMj` across `src/farmbench/**` finds exactly one reader outside `weather.ts`: `src/farmbench/tools/registry/observe.ts:481` (forecast-interval tightening). No energy conversion, no settlement, no agronomy, no scoring system reads it. Sunlight never changes an electron count or a posted cent. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Solar ignores sky conditions.** `precipMm`, `relativeHumidityPct`, and `et0Mm` are generated from seeded normals in the same `dailyWeather` call (`:120-140`), but `solarMj` is independent of them: a torrential rainy day and a clear day at the same run day get identical radiation. There is no cloud-coupling or downdraft/curtailment mechanic for an agent to manage.
- **No current-day solar read.** The only public solar surface is a forecast for future days; `dailyWeather(seed, clock.day).solarMj` is computed internally (e.g. by work-order label checks and scheduler paths) but not published as a tool result. The persona cannot log "today's radiation" from the public surface.

## How to fix

- Make solar a seed-addressed, sky-coupled draw on the existing `weather` RNG stream — e.g. `solarMj = clearSky(day) * cloudFactor(seed, day, precipMm, relativeHumidityPct)` — seeded by `uniform(seed, 'weather', day, 'solar', 0)` so different seeds produce different season-total radiation. Keep `validateDailyWeather` bounds. Add a fixed-seed assertion that season-total `solarMj` differs between seeds 1/2/3 and that rain days reduce radiation.
- Introduce an `energyGeneration` path that consumes the daily `solarMj` (see [stage-4](stage-4-conversion.md) / [stage-5](stage-5-settlement.md)): metered kWh = capacity × performance-ratio × solarMj, so the signal becomes an input to settled revenue.
- Publish today's `solarMj` through a public tool or the observation (see [stage-1](stage-1-orientation.md)).
- Add climate-regime solar modifiers in `applyClimateRegime` so a "high-radiation year" regime is representable, and a stage-7 counterfactual that compares NAV across regimes.

## Evidence

Source-verified: `weather.ts:24,30,103,120-140,233,277,289,308`; `tools/registry/observe.ts:412,445-481`; `grep '.solarMj' src/farmbench/**` (only `observe.ts:481` outside `weather.ts`); `weather.ts#climateRegimeForYear` / `#advanceClimateState`. Runtime probe unavailable (environment EIO), see folder README.
