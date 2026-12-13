# Stage 2 - Weather signal

Question: `dailyWeather` - does radiation vary by day, and is it read by any settlement path?

## What works

- `dailyWeather` (`src/farmbench/engine/weather.ts:374+`) generates seeded daily weather with solar radiation (cloud-damped, validated by `validateDailyWeather`), wind and temperature. Radiation varies by seed/day and climate regime (`lat.md/weather.md`).
- Settlement reads it: `settle_energy_contracts` builds `observedWeather(day) = regimeWeatherForDay(state, day)` -> `weatherForRunDay({seed: energyWeatherSeedForState(state), climate, yearIndex, day})` and sums solar over 365 days plus a wind-season mean (`src/farmbench/tools/registry/diversification.ts:56-83,262-300`).
- `settleEnergyContracts` consumes them: solar kWh = `capacityKw x performanceRatio x seasonSolarMj / 3.6`; wind kWh = `capacityKw x performanceRatio x 8760 x windMultiplier` (`src/farmbench/engine/diversified-enterprises.ts:855-940`, `energyKwhForDay` at 110-125).
- The fallback (no climate seam) is the anchor-normalized clear-sky curve, so a missing weather source never mints more than the published Ames basis (`fallbackClearSkySolarMj`, 805-825).

## What is broken or missing

- Weather is read for the **whole season** at settlement time, not for the days elapsed so far (FB-53-01). The signal is real, but it is a full-year draw available on day 1.
- Wind uses a season-mean resource multiplier clamped to 0..2; there is no per-day wind variation beyond that mean.

## Fix

See FB-53-01: settle only for elapsed days (year-to-date), or gate settlement to a due day.
