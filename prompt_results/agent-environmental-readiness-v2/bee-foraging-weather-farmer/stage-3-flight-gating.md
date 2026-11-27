# Stage 3 — Flight gating (bee-foraging-weather)

**Status: working, with a calibration caveat.** Flyable and non-flyable days are genuinely distinguished by a live `forageIndex`; the upper temperature cutoff is barely reachable.

## Design intent

`lat.md/weather.md` frames daily weather, work windows and regimes as flight gates. Prompt §4 requires the three temperature constants to be live, ordered and calibrated, and `forageIndex` to be consulted by the daily simulation.

## What works

- `forageIndex` (`src/farmbench/engine/apiary-quality.ts:358-408`) combines:
  - driving rain: `precipMm > 5 && blooming → 0` (`:380`);
  - temperature: `<12 °C` or `>38 °C → 0.2`, `18–32 °C → 1`, else `0.65` (`:381-387`);
  - wind: `≤4 m/s → 1`, decaying to a `0.2` floor (`:388-389`);
  - frost (`tMin<2`), bloom dearth floor `0.3`, smoke and drought multipliers (`:392-405`).
- Constants are ordered `FORAGE_MIN_BLOOM_TEMP_C=12 < FORAGE_OPTIMAL_MAX_TEMP_C=32 < FORAGE_MAX_BLOOM_TEMP_C=38` (`apiary-quality.ts:24,31,37`) and all are read at `:382-386` — live, not dead.
- `forageIndex` is called on every apiary tick (`src/farmbench/engine/bees.ts:939-947`) with real `weatherForRunDay` values (`wx` resolved at `:724-729`) and at settlement (`:1325-1333`).
- Reachability: a seed-1 read-only probe of `dailyWeather` produced 55 days with >5 mm rain, 3 days above 32 °C and 0 days ≥35 °C across the year; wind >4 m/s is routine. Cold days (<12 °C) occur in the early nectar season. So rain, wind, cool and optimal bands are reachable.

## What is broken / missing

- The 38 °C hot cutoff lies above the ordinary seeded envelope; only the 5%-probability summer heat spike (`weather.ts:1042-1044`, 5–9 °C added) can cross it, so hot-day nectar suppression is effectively event-gated rather than a normal seasonal risk.
- `forageWeatherFactor` (`src/farmbench/engine/bees.ts:512-536`) — the helper named in the prompt — has no production callers. It is dead code whose role is performed by `forageIndex`.

## How to fix

Either lower `FORAGE_MAX_BLOOM_TEMP_C` to ~35 °C (matching the calibrated flowering-heat threshold) or explicitly document/drive the hot band from an active heat-dome event, and surface an `apiary:heat` alert with the enabling tool. Delete `forageWeatherFactor` or make it delegate to `forageIndex` to remove the misleading duplicate.
