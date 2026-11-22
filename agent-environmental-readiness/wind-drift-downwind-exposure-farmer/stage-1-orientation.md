# Stage 1 — Orientation: can the agent see continuous wind and neighbour geometry?

The agent must read wind speed/direction and identify where downwind neighbours sit before it can plan a spray. **Partly.** Wind speed and direction are genuinely continuous and forecastable, but neighbour distance and bearing — the other half of the drift equation — are hidden from every agent-facing read, and the field observation carries no drift-related field at all.

## What works

- `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts#dailyWeather:103-148`) emits **continuous** `windMs` (`:129`, `2 + 3*u`, range 2–5 m/s) and `windDirectionDeg` (`:130-132`, 0–359° clockwise from north). `DailyWeather.windMs`/`windDirectionDeg` are declared at `:31-33`. [[lat.md/weather#Daily weather]]
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:412-493`) calls `forecastWeatherWithConfidence` (`weather.ts:289-317`) and returns per-day point forecasts plus central-80% bands, including a `windMs` confidence interval (`:482`). The forecast point carries `windDirectionDeg` unchanged from truth (`weather.ts:279`), so direction is visible. [[lat.md/weather#Forecasts]]
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`) exposes the active regime and bounded history; `get_field_status`/field observation expose soil water, temperature and trafficability (`observe.ts:173-190,672-707`). [[lat.md/tool-catalog#Observation and memory]]
- `get_community` and `get_reputation` are callable in every phase and return standing bands and complaint counts (`src/farmbench/tools/registry/community.ts:65-121`).

## What is broken or missing for an AI agent

- **F-03 — field observation has no drift or weather view.** `FieldObservation` (`observe.ts:173-190`) exposes only `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, crop id/stage, tillage, compaction, nitrate, residue, amendment count and intercrop companion. `buildObservation`'s projection (`:672-707`) matches. The whole file contains zero `drift`/`complaint`/`neighbour`/`deposition` strings; alert assembly (`:954-961`) covers `standingDutyAlerts` and `workWindowAlerts` (smoke/lightning/trafficability), not wind-for-spray. The agent cannot see wind-scaled setback, deposition, complaint risk, or even field-local wind in its primary read. [[lat.md/tools#Observations]]
- **F-03 — neighbour geometry is hidden.** `communityReport` (`src/farmbench/engine/community.ts#communityReport:141-167`) returns id/name/kind/standing/band/complaints but **not** `distanceKm`, `bearing` or `sensitiveCrop`, even though `createNeighbourState` stores them (`:77-107`). The only code that reads `neighbour.distanceKm` in a tool is `bid_on_land_auction` (`registry/land-auctions.ts:263-268`), where it prices neighbour bids rather than informing the agent. So the persona cannot compute "who is downwind and how far."
- **F-03 — no read tool for drift geometry.** No tool calls `driftSetbackDistanceM`, `driftDepositionFactor` or `driftComplaintRisk` on the agent's behalf, and `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (`:158`) lists `distanceKm` but no wind/setback/deposition keys. The agent must reconstruct geometry from a generic weather forecast it cannot combine with neighbour locations.
- **F-05 — wind is read at different moments.** The label checker uses `dailyWeather(seed, state.clock.day)` (creation day, `work-order-label-checks.ts:105`) while settlement/complaints use `dailyWeather(seed, appliedAt.day)` / `completedClock.day` (`crop-interventions.ts:228-233`; `crop-operations.ts:571-577`). `fieldWeather` does not alter wind (`weather.ts:385-393`), so a multi-day order can be judged at creation against different wind than at completion.

## How to fix

1. Add `windMs`, `windDirectionDeg`, `driftSetbackM`, `driftDepositionFactor`, `driftComplaintRisk` and a compact `neighbours[{id,bearing,distanceKm,sensitiveCrop,waterBody}]` array to `FieldObservation` (`observe.ts:173-190`) and populate them in `buildObservation` (`:672-707`) from `weatherForRunDay` (`weather.ts:956-971`) plus state-derived geometry.
2. Extend `communityReport` (`community.ts:141-167`) with `distanceKm`, `bearing`, `sensitiveCrop` and `waterBody` so `get_community` becomes a usable drift-orientation read.
3. Add a `get_drift_risk` read tool that returns setback, deposition and complaint risk with the exact `spray_field` arguments to use; expose a `drift` alert in `buildObservation` with `enablingTool`.
4. Resolve wind once per spray event via a single `weatherForRunDay` call shared by the label checker and settlement helpers so creation and completion cannot disagree.

## Evidence

`src/farmbench/engine/weather.ts:31-33,103-148,279,289-317,385-393,956-971`; `src/farmbench/engine/observe.ts:173-190,672-707,954-961`; `src/farmbench/engine/community.ts:77-107,141-167`; `src/farmbench/tools/registry/observe.ts:412-493`; `src/farmbench/tools/registry/community.ts:65-121`; `src/farmbench/tools/registry/land-auctions.ts:263-268`; `src/farmbench/tools/input-schema-fallbacks.ts:158`. Runtime probe unavailable (environment EIO), see folder README. [[lat.md/weather#Field weather]] [[lat.md/tool-catalog#Observation and memory]]
