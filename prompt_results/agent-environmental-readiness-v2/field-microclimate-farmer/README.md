# Audit v2 — the field-microclimate farmer

**Verdict: Not ready.** Core gap: the per-field microclimate seam is thoroughly wired (state, weather, hail, drydown, observation, tool, schema), but no field in any opening, catalog or scenario is ever given a profile, so frost-pocket/elevation/hail/drydown differences are all neutral and only ID-hash location noise differentiates fields.

Lens: per-field frost pockets, elevation, hail exposure and drydown rate making identical regional weather produce different field outcomes, end-to-end through the public tool surface over 365 days (analysis only; no code, no `lat.md`, no live provider).

## Stage documents

1. [Orientation](stage-1-orientation.md) — per-field profile vs. regional weather visibility.
2. [Field resolution](stage-2-field-resolution.md) — regional forecast → field-level weather.
3. [Frost and elevation](stage-3-frost-and-elevation.md) — night temperature and stand risk.
4. [Hail exposure](stage-4-hail-exposure.md) — hail multiplier vs. same swath.
5. [Drydown](stage-5-drydown.md) — moisture trajectory toward equilibrium.
6. [Differential harvest](stage-6-differential-harvest.md) — sequencing fields for yield/moisture.
7. [Profit](stage-7-profit.md) — fixed-seed consequence and NAV.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with resolved-since-prior-audit notes.

## Key docs

`README.md`, `lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, `lat.md/architecture.md`, `lat.md/simulation.md`.

## Key symbols traced

- `src/farmbench/engine/weather.ts#FieldWeatherProfile:594`, `#fieldWeather:612`, `#fieldWeatherProfileForField:671`, `#weatherForField:685`, `#fieldLocationFromId:1132`, `#hailDamageForField:1197`, `#hailSwathIntensity:1152`.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:34-67`.
- `src/farmbench/engine/agronomy.ts:924-972` (hail/lodging into quality).
- `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#estimateCalibratedHarvestMoisturePct:239`; `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture:363`.
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs:140`, `#hailSwathForDay:64`; `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct:489`.
- `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate:979`; `src/farmbench/engine/observe-views.ts:1230-1266`; `src/farmbench/engine/observe.ts:161-166`; `src/farmbench/tools/input-schema-fallbacks.ts:100-104`.

## What works

`FieldWeatherProfile` is now a real optional `FieldState` seam with neutral defaults; `weatherForField` composes regime-aware regional weather with field-local effects; hail multiplier is passed into `hailDamageForField`; the drydown-rate override reaches `estimateCalibratedHarvestMoisturePct`; `get_field_microclimate` is registered; observation and schema carry the four attributes.

## What is broken / missing

No opening scenario, catalog or tool ever **writes** a `microclimate` profile, so `fieldWeatherProfileForField` returns zeros/1 for every field. Hail's `Math.max(..., hailRegionalIntensity)` floor negates sheltered multipliers. Harvest-moisture weather days still come from regional `dailyWeather`. There is no agent tool to author a profile and no microclimate counterfactual.
