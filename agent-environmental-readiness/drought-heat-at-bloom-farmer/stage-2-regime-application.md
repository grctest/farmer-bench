# Stage 2 — Regime application

Does selecting a dry/hot regime actually change daily weather and nectar availability? **The function works, but the regime is unreachable in the scored year and is not agent-selectable.** `applyClimateRegime` is a real mutator, yet a 365-day run is year zero and year zero is hard-coded neutral. There is also no tool route to apply a regime.

## What works

- `applyClimateRegime` genuinely mutates a `DailyWeather`: drought `tMinC +0.5`, `tMaxC +2`, `precipMm ×0.35`, `et0Mm ×1.25`; heat `tMinC +2`, `tMaxC +4`, `precipMm ×0.8`, `et0Mm ×1.3` (`src/farmbench/engine/weather.ts#applyClimateRegime:609-652`, cases at `:618-635`). It returns a new record with rounded numeric fields — not a notice.
- The persisted-state variant `applyClimateRegimeState` (`weather.ts:923-946`) scales a stored regime's `precipitationMultiplier`/`temperatureDeltaC` by its `severity` and applies the temperature delta to tMin/tMax. The persisted regime is written once per year by `advanceClimateState` (`weather.ts:554-580`) through the canonical `createClimateSystem` tick system (`weather.ts:590-606`, wired in `engine/systems.ts:144`).
- `weatherForRunDay` (`weather.ts:956-971`) is the single resolution point actually used by the running season: agronomy (`agronomy.ts:515-520`), apiary (`bees.ts:614-619`), scouting (`scouting.ts:104`), livestock (`livestock.ts:334`) and field-work tools (`registry/field-work.ts:516,1474`). A dry regime that *were* active would change temperature, precipitation and ET for the whole farm, including colonies. [[lat.md/weather#Climate regimes]]
- Regime parameters are catalog-backed and bounded (`climateRegimeStateForYear` at `weather.ts:495-547`; `CLIMATE_REGIME_SHAPE` drought/wet/heat/cool at `:445-493`), and multi-year regimes can be read through `get_climate` (`tools/registry/advanced-systems.ts:1614-1645`). [[lat.md/catalog#Catalog bundle]]

## What is broken or missing for an AI agent

- **F-01 — year zero is permanently neutral.** `climateRegimeForYear` returns `'neutral'` before its RNG draw whenever `yearIndex === 0` (`weather.ts:410`), and the fallback draw table only covers later years (`:422-426`). `advanceClimateState` explicitly returns the unchanged climate when `clock.yearIndex === 0 && active === undefined` (`weather.ts:568`), so `createClimateSystem` never writes a regime and `weatherForRunDay` falls into `applyClimateRegime(regional, 'neutral')`. A fixed-seed 365-day run — the benchmark horizon — therefore **never applies a drought or heat regime**, whatever the seed. [[lat.md/simulation#Phase clock]]
- **F-09 — no tool selects a regime.** `applyClimateRegime` is a pure engine function with no dispatcher route; the only climate tool is read-only `get_climate` (`advanced-systems.ts:1614-1645`). The persona's "Regime application" step cannot be performed through the public tool surface — a scenario/config hook or a season-level seed setting is the only path, and that path is inert in year zero.
- **F-08 — the regime never touches humidity.** `relativeHumidityPct` is computed inside `dailyWeather` (`weather.ts:142-146`, model at `:150-180`) *before* the regime is applied; `applyClimateRegime` spreads the original value through (`weather.ts:645-651`) and `applyClimateRegimeState` does the same (`:937-945`). A hot/dry day keeps the humidity of the cooler/wetter base day. Since the apiary forage index has no humidity input (`apiary-quality.ts#forageIndex:181-215`), "desiccation" has no signal even if the regime were live.
- **F-01 — catalog probability is unavailable in year one.** `climateRegimeForYear` only consults `catalog.regimes` on `yearIndex >= 1` (`weather.ts:411-421`), so `lat.md/weather`'s catalog-backed regime distribution cannot influence a one-year run at all.

## How to fix

1. Decide policy explicitly: either let year zero draw a regime (gate it behind an opt-in scenario flag so golden hashes stay stable), or document that climate regimes are a multi-year-only feature and stop treating them as a one-year stress lever. In `climateRegimeForYear`, replace the unconditional `if (yearIndex === 0) return 'neutral'` (`weather.ts:410`) with a config/flag check; mirror it in `advanceClimateState` (`weather.ts:568`) and in the `get_climate` description (`advanced-systems.ts:1623`).
2. If the persona should select a regime, add a scenario-level `set_climate_regime` (or scenario config field) that seeds `state.climate.regime` through `advanceClimateState`-shaped state, then expose it via the dispatcher; do not expose the pure helper directly.
3. Make temperature/precipitation changes recompute humidity: after applying a regime, set `relativeHumidityPct = relativeHumidityForDay(seed, day, adjustedWeather)` in both `applyClimateRegime` (`weather.ts:645-651`) and `applyClimateRegimeState` (`:937-945`); carry the change into `forecastWeather` (`weather.ts:232-285`). See [stage-3-nectar-desiccation.md](stage-3-nectar-desiccation.md).

## Evidence

Source-verified: `engine/weather.ts:344,402-427,445-547,554-606,609-652,923-971`; `engine/systems.ts:144`; `engine/agronomy.ts:515`; `engine/bees.ts:614`; `engine/scouting.ts:104`; `engine/livestock.ts:334`; `tools/registry/field-work.ts:516,1474`; `tools/registry/advanced-systems.ts:1614-1645`; `engine/clock.ts:76-78,122-130`. [[lat.md/weather#Climate regimes]] [[lat.md/architecture#Run lifecycle]]
