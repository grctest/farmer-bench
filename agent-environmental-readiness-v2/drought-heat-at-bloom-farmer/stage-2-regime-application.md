# Stage 2 — Regime application (drought-heat-at-bloom)

**Status: working.** Selecting/drawing a dry or hot regime mutates real daily weather.

## Design intent

`lat.md/weather.md#Climate regimes` documents catalog-backed regimes and `applyClimateRegime`; prompt §3.2 asks whether selecting a dry/hot regime changes weather and nectar availability.

## What works

- `climateRegimeForYear(seed, yearIndex, catalog)` (`src/farmbench/engine/weather.ts:716-740`) draws from the catalog (`catalog/data/climate/regimes.json`: drought 12%, wet 10%, heat 8%, neutral 50%, cool/variable probability 0). A read-only probe for seed 1 returned `drought` for year 0 — the "year 0 forced neutral" finding is resolved.
- `createClimateSystem` (`weather.ts:944-979`) calls `advanceClimateState` (`:890-934`) with the post-tick clock, persisting a regime record on state; `weatherForRunDay` (`:1465-1502`) then applies `applyClimateRegime` (no persisted regime, `:983-1044`) or `applyClimateRegimeState` (persisted, `:1401-1455`), changing tMax/tMin, precipitation, ET, solar, wind and recomputed humidity (`relativeHumidityForDay` at `:1446-1453`).
- Both the apiary tick (`bees.ts:724-729`) and agronomy (`agronomy.ts:585-589`) resolve weather via `weatherForRunDay` with `state.climate`, so the same regime reaches honey and crops.

## What is broken / missing

- There is no public tool to *select* a regime for the scored run; it is seed-determined. The prompt's "selecting a dry/hot regime" is only possible via seed choice or `start_disaster_campaign`, not a `set_climate`/`apply_climate_regime` tool. For fixed seed 1 the agent is handed drought, not offered a choice.
- The comment at `weather.ts:1463` still says "Year zero stays neutral", contradicting the live code and docs — a documentation defect.

## How to fix

Either add an explicit `apply_climate_regime` tool that writes a state regime for scenario setup, or document that regime selection is seed-driven and add a scenario-library entry for hot/drought years; fix the stale comment.
