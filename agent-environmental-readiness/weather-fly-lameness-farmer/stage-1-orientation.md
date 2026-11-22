# Stage 1 — Orientation

The agent needs to see the hot/wet outlook, herd health, fly/lameness pressure, and footbath/shear status before penalties land. The read surface for weather and climate is healthy, but there is no consolidated pressure view: fly risk, footbath lameness, shear relief and barn hygiene are not surfaced in `buildObservation` alerts, and `get_herd_status` omits the parasite programme and shear stamps.

## What works

- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and returns `forecastWeatherWithConfidence` intervals; `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1617`) exposes the active regime, bounded history and catalog definition. The wet regime multiplies precipitation by 1.45 and the heat regime adds 4 °C to `tMaxC` (`src/farmbench/engine/weather.ts:624-635`), so the agent can see seasonal pressure coming. [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- `get_observation` (`src/farmbench/tools/registry/observe.ts:251`) publishes fields, herds, notices, deadlines, opportunities and alerts from `buildObservation` (`src/farmbench/engine/observe.ts:667`). [[lat.md/tools#Observations]]
- `get_herd_status` returns `healthPct`, `care` staleness, `bcsTrend`, reserves and housing (`src/farmbench/tools/registry/foundation.ts:246-260`), so health and condition direction are visible.
- `manage_livestock action=programme_status` returns `fecEpg`, `drenchPlanId`, `footbathRotationId`, `flyControlWindowId` and housing-check age (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:294-322`) — the only place footbath/fly state is explicitly readable.
- `manage_predation action=status` returns `beddingConditionPct`, `pestCount`, controls and events, plus alert ids (`src/farmbench/tools/registry/predation.ts:100-119`).
- Schema fallbacks expose the needed arguments: `action`, `herdId`/`herd_id`, `days`, `field_id` for the relevant tools (`src/farmbench/tools/input-schema-fallbacks.ts:115-237` and `input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No fly/lameness/shear pressure in observation.** `buildObservation`'s alert assembly (`src/farmbench/engine/observe.ts:940-969`) imports ~30 domain alert functions — `predationAlerts`, `herdHealthAlerts`, `herdWorkAlerts`, etc. — but none for husbandry discipline. `HerdObservation` (`:193-210`) exposes `healthPct`, `avgWeightKg`, reserves and `productUnits`, not `parasiteProgramme`, fly window, footbath rotation or shear age. [[lat.md/tools#Observations]]
- **`get_herd_status` omits shear and parasite state.** `daysSinceShear` exists (`src/farmbench/engine/care.ts:200-210`) but `careStatus` (`:213-258`) returns only feed/water/bedding/vet/inspection ages — no shear age. There is no tool returning `shearReliefActive` or `care.lastShearYearIndex` directly.
- **Pressure is only visible after it has been posted as a notice.** `herdDiscipline` pushes notices like `fly control not set for the season: strike and stress` and `footbath rotation slipped in wet weather: lameness spreads` (`src/farmbench/engine/livestock-husbandry.ts:483,498-500`), which `livestock-tick.ts:369-379` turns into `HUSBANDRY_DISCIPLINE` notices. An agent that does not call `manage_livestock programme_status` or read notices cannot anticipate the penalty.
- **Misleading profit guidance.** `get_profit_levers` advertises `shear_wool` as the tool for "Shear and sell wool" (`src/farmbench/engine/profit-opportunities.ts:163-166`), but no tool with that name is registered anywhere in `src/farmbench/tools/`; the live shearing path is `husbandry_task task=shear`. [[lat.md/tool-catalog#Crop and animal expansion]]

## How to fix

- Add a `herdPressure` view to `HerdObservation` (`observe.ts:193-210`) carrying `flySeason`, `flyControlCurrent`, `wetMonth`, `footbathDue`, `shearReliefActive` and `daysSinceShear`, populated from `herd.parasiteProgramme` and `herd.care`.
- Add a `husbandryDisciplineAlerts()` source to `buildObservation` (`observe.ts:940-969`) with `enablingTool` values `manage_livestock` (`action=fly_control`/`footbath`) and `husbandry_task` (`task=shear`) so an agent sees pressure *before* the nightly notice.
- Include `shearDays` in `careStatus` (`care.ts:213-258`) and `parasiteProgramme` in `get_herd_status` (`foundation.ts:246`).
- Change the `wool` lever in `profit-opportunities.ts:163-166` to `tool: 'husbandry_task'`, `requires: 'a sheep flock and herdId'`, or register a real `shear_wool` tool.

## Evidence

Source-verified: `observe.ts:193-210,667,940-969`; `foundation.ts:246-260`; `care.ts:200-210,213-258`; `registry-livestock-parasites.ts:294-322`; `registry/predation.ts:100-119`; `livestock-husbandry.ts:483,498-500`; `livestock-tick.ts:369-379`; `profit-opportunities.ts:163-166`; `registry/observe.ts:251,412`; `registry/advanced-systems.ts:1617`; `weather.ts:609-639,956-971`. Runtime dispatcher probe unavailable (no `bun` / injected EIO), see folder README.
