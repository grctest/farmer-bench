# Verification — solar radiation generation

## What was verified

- `dailyWeather` computes day-varying `solarMj` from a clear-sky envelope,
  cloud factor and the Ames anchor (`src/farmbench/engine/weather.ts:359-418`).
- `forecastWeatherWithConfidence` publishes `solarMj` intervals
  (`weather.ts:666-670`).
- `AMES_ANCHOR.solarMjPerM2PerDay = 15.3` is a real station normal
  (`src/farmbench/engine/calibrated-weather.ts:28`).
- `convertFieldToEnergy` posts capital, records a structure and sets the
  `energyUse` seam (`src/farmbench/engine/diversified-enterprises.ts:571-720`).
- `energyKwhForDay` is linear in solar radiation (`diversified-enterprises.ts:111-120`).
- `settleEnergyContracts` derives kWh from season solar, applies condition,
  splits export, and posts cash (`diversified-enterprises.ts:766-924`).
- The settlement tool sums all 365 days irrespective of clock day
  (`src/farmbench/tools/registry/diversification.ts:269-284`).
- `energyPaybackYears` uses the flat constant (`diversified-enterprises.ts:379-382`).

## What was NOT verified

- No runtime probe of the dispatcher or tool invocation.
- No 365-day simulation re-run; no numeric revenue comparison across radiation
  years was metered.
- Forecast skill/interval coverage was not scored at runtime.

## Queries used

- `grep ENERGY_ECONOMICS|convertFieldToEnergy|settleEnergyContracts|energyPaybackYears` (`*.ts`)
- `grep solarMj|AMES_ANCHOR|solarGddModifier` (`*.ts`)
- `grep POWER_BUY_CENTS_PER_KWH|ENERGY_GRID_EXPORT_SHARE|ENERGY_SETTLEMENT_DAYS` (`engine/*.ts`)
- `grep regimeWeatherForDay` (`*.ts`)

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | H1, H2, M1, L1 |
| committed-artifact | 0 |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. No model
provider, no dispatcher probe, no lat CLI.
