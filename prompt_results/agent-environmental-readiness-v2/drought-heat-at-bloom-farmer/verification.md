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

## Enhancement pass

Re-verified against current source: `applyClimateRegime`/`applyClimateRegimeState` split (`weather.ts:1309-1390`, `:1871-1925`, `:1946-1977`); no climate-regime tool in `tools/registry/events.ts`; `droughtDesiccationFactor` and `forageIndex` (`apiary-quality.ts:107-110`, `:398-448`); honey accrual including `forageWeather` (`bees.ts:426-431`, `:1200-1233`); flowering heat rules and kill gate (`timing-curves.ts:275-287`, `:624-717`; `agronomy.ts:1791-1822`, `:1902-1913`); `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`events.ts:529-531`); declared vs live heat-dome trigger (`calibrated-weather.ts:350-362`).

Queries: `HEAT_DOME_REQUIRED_HOT_DAYS|HEAT_DOME_TRIGGER_TEMP_C`; `floweringHeatFactor|floweringHeatYieldFactor|FLOWERING_HEAT_RULES|minimumHotDays`; `droughtDesiccationFactor|nectarFlow|nectarFactor`; `applyClimateRegime|applyClimateRegimeState|climateRegimeForYear`; `forageWeather`; `droughtSeverity|DROUGHT_DEARTH_SEVERITY` (all scoped to `src/farmbench`).

Dispositions: F34-01 confirmed; F34-02 corrected (Medium -> Low; honey is already drought-scaled via `forageWeather`, so the proposed fix would double-count); F34-03 confirmed; F34-04 confirmed; F34-05 confirmed. Not re-probed: actual seed-42 tMax crossing, heat-kill firing, realized profit. Evidence classes: source-verified for every claim; no runtime probe.
