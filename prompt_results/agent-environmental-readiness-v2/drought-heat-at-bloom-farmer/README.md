# Drought-heat-at-bloom farmer — agentic-readiness audit

**Verdict: Partially ready.** Every drought and bloom-heat mechanic is live and reaches honey/contract cash, but the 5-consecutive-hot-day anthesis *kill* gate is unreachable on seed 1 (runtime probe: max streak 2 neutral/drought, 3 heat), no fixed-seed profitable drought/heat hedge is published, and drought desiccation floors at 0.44 of clean forage rather than near zero.

**Lens/persona.** Dry/hot regimes desiccate nectar; extreme heat at anthesis blasts pollination. Honey-only apiary, seed 1, public tools, no live provider. Crop flowering is in scope only as bee nectar/pollination substrate.

## What works (source-verified)

- Year 0 draws a real climate regime: `weather.ts#climateRegimeForYear:837`, `#advanceClimateState:1011`; the climate system enables work windows at `weather.ts:1081`. `applyClimateRegime:1104` and `#applyClimateRegimeState:1522` mutate tMin/tMax/precip/et0/solar/wind and recompute humidity via `#relativeHumidityForDay:413`.
- Drought severity in `bees.ts#createApiarySystem:908-918` (event 0.8 / drought regime 0.6 / ≥14-day dry streak ≤0.7) is passed to `#forageIndex` (`apiary-quality.ts#forageIndex:358`) via `bees.ts:1090-1098` and again at settlement `bees.ts:1510-1518`. Runtime probe: clean forage 1.0 → drought-0.8 forage 0.44.
- The calibrated bloom heat curve is live: `timing-curves.ts#floweringHeatYieldFactor:656` called at `agronomy.ts:1319`, folded into `thermalQuality` at `agronomy.ts:1511-1515`. Runtime probe: corn at 37 °C × 3 hot days → 0.775; 34 °C → 1. Heat-dome stand kill at `agronomy.ts:1404-1415` needs ≥5 hot days (`events.ts#HEAT_DOME_REQUIRED_HOT_DAYS:158`).
- Observation surfaces regime/climate/heat-dome and drought-forage (`observe.ts:1905-1939`, `observe-alerts.ts:1041-1051`), with `get_field_status` now a registered tool.

## What is broken or missing

1. **High** — Anthesis heat *kill* unreachable on seed 1: max ≥35 °C streak 2 (neutral/drought) / 3 (heat) by runtime probe; kill needs 5 and the heat_dome event also needs 5 (`events.ts:163-181, 322-327`). Fix: calibrate thresholds/streak or arm kill from a rolled `heat_dome` event.
2. **High** — No profitable fixed-seed hedge scenario: `docs/reference/scripted-year-baseline.json` seeds 1–3 are all `profitable:false`; `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no drought/heat apiary lens. Fix: publish paired regime counterfactuals.
3. **Medium** — No-catalog climate fallback disagrees with catalog order: seed-1 draw 0.0715 → `drought` via fallback (`weather.ts:856`) but `neutral` with shipped catalog (`regimes.json`: neutral 0.50 first). Fix: make fallback cumulative match the catalog.
4. **Medium** — `droughtDesiccationFactor` floor 0.3 (`apiary-quality.ts:102-105`) caps honey at ~44–58% of clean, not near zero.
5. **Low** — Dead `timing-curves.ts#floweringHeatFactor:269` (no production callers) and stale `agronomy.ts.new` duplicate mislead audits.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Regime application](stage-2-regime-application.md) · [3 Nectar desiccation](stage-3-nectar-desiccation.md) · [4 Anthesis heat](stage-4-anthesis-heat.md) · [5 Pollination contracts](stage-5-pollination-contracts.md) · [6 Harvest and grade](stage-6-harvest-and-grade.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`, `lat.md/crops.md#Planting timing and weather losses`, `lat.md/livestock.md#Apiary`; `weather.ts#applyClimateRegime`, `agronomy.ts#createAgronomySystem`, `timing-curves.ts#floweringHeatYieldFactor`, `calibrated-weather.ts#CALIBRATED_EXTREMES`, `bees.ts#createApiarySystem`.

## Method / constraints

Design docs read first; every mechanic re-verified against current source (older audit folders were stale). Runtime probes used Node v26 type-stripping on pure engine functions only; no live model provider, no source/docs modified.
