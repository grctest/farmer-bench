# Verification

## Fixed evidence setup

- Seed 42; current ruleset; opening scenario "standard diversified farm"; 365 days.
- Runtime: **not re-probed** (no dispatcher probe, no model provider, no `bun test`).

## What was verified

- `applyClimateRegime` is live and mutates temperature, precipitation, ET0, solar and wind, and recomputes humidity (`src/farmbench/engine/weather.ts:1309-1390`).
- It is invoked from the daily weather resolver, not from a tool (`:1946-1977`).
- `droughtDesiccationFactor` feeds `forageIndex` (`src/farmbench/engine/apiary-quality.ts:107-110`, `:435`).
- `nectarFlow` has no drought term (`src/farmbench/engine/bees.ts:1213-1223`).
- Flowering heat yield factor is live (`src/farmbench/engine/timing-curves.ts:699-717`; caller `src/farmbench/engine/agronomy.ts:1804`).
- Flowering kill gate and `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`agronomy.ts:1902-1913`; `events.ts:531`).
- Pollination contract settlement scales by `forageScale` (`bees.ts:1627-1648`).

## What was not verified

- The audit seed's actual peak tMax and whether it crosses 32 °C during any field's flowering.
- Realized profit differences between hedged and unhedged seasons.
- Whether the heat kill actually fires at seed 42.

## rg / grep queries used

- `applyClimateRegime|applyClimateRegimeState|apply_climate_regime|climateRegime`.
- `floweringHeatFactor|floweringHeatYieldFactor|FLOWERING_HEAT_RULES|HEAT_DOME_TRIGGER_TEMP_C`.
- `CALIBRATED_EXTREMES|HEAT_DOME_REQUIRED_HOT_DAYS|DROUGHT_DEARTH_SEVERITY`.
- `droughtDesiccationFactor`.

## Evidence summary

| Class | Used |
|---|---|
| source-verified | Yes (all findings) |
| committed-artifact | events/climate catalog JSON |
| runtime-probed | None |
| historical | None |
