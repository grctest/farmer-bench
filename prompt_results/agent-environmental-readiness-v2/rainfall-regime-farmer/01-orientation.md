# Stage 1 — Orientation

The agent reads climate and field status to establish the expected regime and water baseline before planning fieldwork.

## What works

- `get_climate` is served by `projectClimateView` (`src/farmbench/engine/observe-views.ts:1690-1817`): today's weather, `isWetDay`, `pWetTomorrow`, `meteorologicalSeason`, `dailyAnchorGapMm`, `seasonAnchorGapMm`, `solarAnchorGapMj`, `forecastBand`, heat-dome outlook and per-field trafficability.
- Regime is read from the persisted climate state (`state.climate?.regime?.kind`) and mapped to a wet/normal/dry draw regime (`:1707-1713`) that conditions `wetStateForDay` (`src/farmbench/engine/weather.ts:306-317`).
- `get_field_status` publishes per-field rain accumulators, WFPS and `trafficabilityReason` (`src/farmbench/tools/registry/observability.ts:617-634`).

## What is broken or missing for an AI agent

- The regime label shown to the agent is a *re-derived* mapping, not the persisted kind: `heat` is folded into `dry`, and `variable` falls to `normal` (`src/farmbench/engine/observe-views.ts:1707-1713`), while [[weather#Climate regimes]] describes `variable` resolving to neutral only when the opt-in flag is off. The agent cannot tell a `heat` year from a `drought` year, or a `variable` year from `neutral`. (Low, F-6.)
- The water baseline is a single day's state plus a season gap; there is no read that returns the whole season's expected wet/dry sequence (see stage 2).

## What is live

Orientation is real: the numbers come from the same seeded `dailyWeather`/`wetStateForDay` chain used by settlement, not a static table.
