# Stage 1 — Orientation (rain/cold forecast, young stock, bedding, inventory)

**Question:** can the agent see exposure versus protection before it acts — cold/wet forecast, newborn counts, bedding status, and brooder/creep inventory?

## What works

- **Weather and forecast reads are live.** `dailyWeather` (`src/farmbench/engine/weather.ts:103-148`) generates seeded `tMinC` (`:120`) and `precipMm` (`:126`); monthly normals reach `tMin −8 °C` in winter and March `tMin −1 °C` with 45 mm mean precip (`MONTHLY_NORMALS`, `:72-89`). `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:412,414,455`) calls `forecastWeatherWithConfidence`, so cold/wet windows can be anticipated. `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1617`) exposes the active regime ([[lat.md/weather#Forecasts]], [[lat.md/weather#Climate regimes]]).
- **Herd counts and care ages are readable.** `buildObservation` publishes `herds` with `id`, `speciesId`, `head`, `healthPct`, `avgWeightKg`, breeding/calving-due (`src/farmbench/engine/observe.ts:193-210,708-725`). `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:71-76,501-545`) returns `care: careStatus(...)` (`:246`) — which includes `lastBeddingDays` (`src/farmbench/engine/care.ts:216,251`) — plus `bcsTrend` (`:249`) and housing grade. `readiness.herdCare` in the compact observation carries due-care reasons and `neglected` (`observe.ts:813-850`). So bedding staleness and head count are perceivable.
- **Bedding and shelter/brooder/creep are agent-controllable** through `husbandry_task task=bedding` (`src/farmbench/tools/registry/animal-care.ts:195-252`) and `manage_livestock` actions `shelter`, `microclimate`, `parturition` (see stages 3–5).

## What is broken or missing for an agent

- **No exposure-versus-protection view.** `HerdObservation` (`observe.ts:193-210`) has **no** `shelterKind`, `brooderTempC`, `creepZoneWarmed`, `daysSinceBirth`, `newborn` flag, `beddingDry`, or cold-wet exposure/risk field. `get_herd_status`'s documented readouts (`foundation.ts:71-76`) and its data assembly (`:235-260`) likewise omit all five micro-environment handles. An agent can read that a herd has 40 head and stale bedding, but not that it is `open` + wet, that 6 head are 2 days old, or that creep warmth is off.
- **No pre-loss cold-wet alert.** `buildObservation` has no cold-wet/newborn alert source; `noticeEnablingTool` (`observe.ts:2165-2179`) maps only `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`, `CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN` and `ELEVATOR_REJECTED` — not `HUSBANDRY_DISCIPLINE`, the code the nightly discipline notices use (`src/farmbench/engine/livestock-tick.ts:376`). Loss notices therefore arrive the *next* day as plain text with no enabling tool.
- **Inventory is conceptual, not literal.** There is no brooder/creep equipment count or catalog SKU; "deployment" is a priced write of a state field (`microclimateLivestock`, `registry-livestock-husbandry.ts:1131-1165`), not an inventory draw ([[lat.md/tool-catalog#Field and animals]]).
- **Discoverability:** `manage_livestock`'s description (`src/farmbench/tools/livestock/livestock.ts:17`) enumerates feed/water/collect/treat/etc. but never names `microclimate`, `shelter`, or `parturition` actions, nor the `brooderTempC`/`creepZoneWarmed`/`shelterKind` arguments (F-06).

## Fix

Add `shelterKind`, `brooderTempC`, `creepZoneWarmed`, `daysSinceBirth`/newborn head, `beddingDry`, and a computed `coldWetExposure`/`coldWetRisk` to `HerdObservation` (`observe.ts:193-210,708-725`) and to `herdStatus` (`foundation.ts:235-260`); add a `newborn_exposure` alert in `buildObservation` with `enablingTool: 'manage_livestock'` and a `HUSBANDRY_DISCIPLINE` case in `noticeEnablingTool` (`observe.ts:2165-2179`). Publish the microclimate/shelter actions and arguments in the `manage_livestock` description (`livestock.ts:17`) and per-tool fallback keys (`registry.ts:234-247`).

**Verdict for this stage:** weather/cold-wet *forecast* orientation works; *protection* orientation does not — the agent is blind to the very state it must manage. See [findings-and-fixes.md](findings-and-fixes.md) F-02, F-06.
