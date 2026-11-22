# Stage 1 — Orientation

The agent's first need is to see solar capacity, contract terms, and the daily radiation signal before committing capital. The read surface is partly healthy: `get_enterprise_status` exposes the energy economics table, payback and decommission liability, and field/forecast/climate reads are live. But the compact observation never carries a radiation, capacity, settlement-due, or payback signal, so the agent must proactively call several specialized tools to discover the solar state, and nothing tells it that a contract is waiting to be settled.

## What works

- `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:207-238`, phase `*`) returns the whole `diversified` seam (`events`, `energySites`, `digesters`), a per-technology `energyEconomics` map built from `ENERGY_ECONOMICS` with `paybackYears` and `navDeltaCentsPerAcre` (`diversification.ts:222-231`), the total `decommissionLiabilityCents`, and the agritourism offerings. A provider tool caller can invoke it with `action` alone (`tools/input-schema-fallbacks.json`, `get_enterprise_status: ["action"]`). [[lat.md/tool-catalog#Markets and logistics]]
- Each `EnergySite` on that read carries `technology`, `acres`, `capitalCents`, `annualRevenueCents`, `installedYearIndex`/`installedDay`, and `lastSettledYearIndex` (`src/farmbench/engine/diversified-enterprises.ts:94-107`), so an agent can see installed capacity and whether a site settled this year — if it thinks to call this tool.
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:412`, handler `:445-478`) returns multi-day `forecastWeatherWithConfidence` points whose `point.solarMj` and `confidence.solarMj` interval are genuinely present (`weather.ts:277,308`; narrowed by sensors at `observe.ts:481`). `get_climate` (`advanced-systems.ts:1617`) reports the active regime. [[lat.md/weather#Forecasts]] [[lat.md/weather#Climate regimes]]
- `get_field_status` / `get_fields` expose per-field `acres`, `trafficable`, soil water/temperature and crop stage (`src/farmbench/engine/observe.ts#FieldObservation:173-188`), so the agent can find an empty field for conversion. `convert_field_to_energy` is registered with no state-availability gate, so it is visible in M/A/E phases like any other market tool. [[lat.md/tool-domains#Registry groups]]
- Tool registration is singular and clean: `diversificationToolEntries` is imported once at `src/farmbench/tools/registry.ts:28` and spread once at `:168`; no duplicate `convert_field_to_energy`, `settle_energy_contracts`, or `get_enterprise_status` names exist in `src/`.

## What is broken or missing for an AI agent

- **No solar or energy signal in the observation.** `FieldObservation` (`observe.ts:173-188`) has no `solarMj`, `radiationMj`, `energyCapacityAcres`, `energyRevenueCents`, or `settlementDue` field, and `buildObservation` (`observe.ts:667`) never assembles one. The only energy breadcrumb is a bare count `diversified.energySites` in the optional `diversified` summary (`observe.ts:530-532`, built at `:1277`) — no contract terms, no revenue-to-date, no payback progress. [[lat.md/tools#Observations]]
- **No alert or deadline nudges the agent to settle.** `enterpriseAlerts` (`:1965-2100`) is included in the observation alert list (`:969`) but handles owner recovery, domain presence, dairy, calving, herd health, ponds and cover crops only — there is no energy branch, no `ALREADY_SETTLED`/settlement-due reminder, and no link to `settle_energy_contracts`. With no automatic night settlement (F-04), an agent that never calls the tool simply books no energy revenue all year.
- **Today's radiation is not directly readable.** `get_weather_forecast` forecasts *future* days; there is no public read that returns the current day's `dailyWeather().solarMj`. The agent can infer the seasonal sine, but no tool publishes the daily observed value that the persona is supposed to read.
- **Schema fallbacks under-describe the read tools.** `settle_energy_contracts` and `get_enterprise_status` expose only `action`, and no `energy`/`solar` argument key exists in `input-schema-fallbacks.ts` (only unrelated `energy_cost_cents_per_kwh` / `energy_kwh_per_ml` for water pumping). Discovery of the solar tools depends on the registry descriptions alone. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Add `solarMjToday`, `solarMjForecastP50`, `energyCapacityAcres`, `energyRevenueYtdCents`, `energySettlementDue`, and `energyPaybackYears` to the `diversified` observation summary (or a new `energy` block) in `observe.ts:530-532` and populate it in `buildObservation` around `:1277`, sourcing `dailyWeather(seed, clock.day)` and the `EnergySite` records.
- Add an `energyAlerts()` source to `buildObservation` (near the `enterpriseAlerts(state)` call at `:969`) that emits `energy:settlement_due` with `requires: 'settle_energy_contracts'` and a `finance` severity when `lastSettledYearIndex !== clock.yearIndex`.
- Publish the current-day radiation through a public tool (e.g. extend `get_weather_forecast` with a `today` field, or add `get_weather_today`) so the agent can read the signal it is supposed to trade on.
- Extend `input-schema-fallbacks.json` entries for the energy tools to include the real args and add a `solarMj`/`technology` key so provider callers can discover the surface.

## Evidence

Source-verified: `diversification.ts:207-238`; `diversified-enterprises.ts:94-107`; `observe.ts:173-188,412,445-481,530-532,667,969,1277,1965-2100`; `advanced-systems.ts:1617`; `registry.ts:28,168`; `input-schema-fallbacks.json`; `weather.ts:277,308`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
