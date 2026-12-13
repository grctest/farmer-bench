# Verification - 53 solar-wind-electricity farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Economics and lifecycle: `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`, `ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_SETTLEMENT_DAYS`, `ENERGY_GRID_EXPORT_SHARE`, `DIVERSIFIED_RESALE_SHARE`, `DIVERSIFIED_DECOMMISSION_SHARE` (`src/farmbench/engine/diversified-enterprises.ts:86-125,268-284`); `energyConversionQuote` (168-206); `convertFieldToEnergy` (639-800); `settleEnergyContracts` (855-1000); `retireDiversifiedEnterprise` (1369-1500).
- Weather link: `dailyWeather` (`src/farmbench/engine/weather.ts:374+`); `regimeWeatherForDay` -> `weatherForRunDay` (`src/farmbench/tools/registry/diversification.ts:56-83,262-300`); `fallbackClearSkySolarMj`, `energySeasonSolarMjTotal` (`diversified-enterprises.ts:805-845`).
- Tools: `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:152-720`).
- Docs: `lat.md/enterprise-economics.md` (energy sections), `lat.md/land-water.md#Farm utilities`, `lat.md/weather.md`.

## What was not verified

- No fixed-seed run, no dispatcher invocation, no cash/NAV measurement. **Runtime not re-probed.**
- Realized annual energy revenue for any seed.

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Conversion books capital, structure, field seam and liability | diversified-enterprises.ts:639-800 | source-verified |
| Settlement is weather-linked and once per site-year | diversified-enterprises.ts:855-985; diversification.ts:262-300 | source-verified |
| Price comes from catalog tariff, not caller | diversified-enterprises.ts:925-940 | source-verified |
| Settlement has no due-day gate | diversified-enterprises.ts:855-870; diversification.ts:261-266 | source-verified |
| Decommission is discharged for cash | diversified-enterprises.ts:1369-1500 | source-verified |
| Retirement is enterprise-wide | diversified-enterprises.ts:1369-1390; diversification.ts:642-720 | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
