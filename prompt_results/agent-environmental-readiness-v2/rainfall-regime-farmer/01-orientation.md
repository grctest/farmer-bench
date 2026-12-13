# Stage 1 - Orientation

Does the agent see the expected regime and water baseline before it acts?

## What works

- `get_climate` reports the active multi-year regime, bounded history,
  catalog definition and last-update stamp, returning an empty regime in
  neutral year zero (`src/farmbench/tools/registry/advanced-systems.ts:2700-2726`).
  `source-verified`.
- The farm observation's weather view publishes today's temperature,
  precipitation, et0, solar, wind, humidity, `isWetDay`, `pWetTomorrow`,
  `meteorologicalSeason`, `dailyAnchorGapMm`, `seasonAnchorGapMm`,
  `solarAnchorGapMj`, `forecastBand` (wet/dry streak, tomorrow's wet
  probability, regime), a bounded three-day `forecastOutlook`, work-window
  status and per-field trafficability
  (`src/farmbench/engine/observe-views.ts:1765-1921`). `source-verified`.
- The regime is one authority: `weatherForStateRead` threads seed, climate,
  year index and catalog, and `weatherForRunDay` delegates to it
  (`src/farmbench/engine/weather.ts:1969-2067`). `source-verified`.

## Gaps

- `get_climate` is a regime readout only. It publishes no season-scale
  statistics: no wet-day count, spell lengths, realized-vs-anchor total or
  band distribution. An agent must reconstruct those from the observation or
  its own memory. `source-verified`.
- The observation's `seasonAnchorGapMm` is the only water-baseline number, and
  it is biased low by construction (see stage 3). `source-verified`.

## Agent consequence

Orientation works: the regime, today's wet/dry state and tomorrow's wet
probability are visible. There is no single tool that answers "how is this
season's rainfall tracking against normal", which is the rainfall-regime
agent's core question.
