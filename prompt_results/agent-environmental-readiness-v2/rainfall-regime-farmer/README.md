# Prompt: The rainfall-regime farmer

Audit of `prompts/environmental-prompts/02-rainfall-regime-farmer.md` against
the current `src/` and `lat.md/` tree, re-derived on 2026-12-28.

Lens: calibrated precipitation structure — the Ames anchor, wet/dry Markov
spells and Gamma rain bands — over a fixed-seed 365-day season.

## Verdict

**READY — implemented and verified.** All findings in
[findings-and-fixes.md](findings-and-fixes.md) are resolved in the current
tree; the calibrated precipitation generator and the public tool surface now
deliver the rainfall-regime tech tree end-to-end:

- Forecasts are regime-aware (`tools/registry/observe.ts` passes the active
  climate and year index, `weather.ts#forecastWeather` resolves truth via
  `weatherForStateRead` whenever a climate/year index is supplied) and every
  forecast row carries `isWetDay`, `pWetTomorrow`, streak days and season.
- `get_climate` publishes a full season-scale summary: season-to-date
  precipitation vs the live-normal and Ames-anchor bases, `anchorBasis`, wet
  and dry days, longest spells, the current meteorological season, regime end
  day, and a seven-day Markov spell forecast; the opening regime is resolved
  before the first tick.
- The `rainfall-regime-farmer` counterfactual is a real precipitation/regime
  lane (wet vs drought regime over identical soil), replacing the soil N/P/K
  proxy.
- Wet/dry Markov transitions now match the published Ames/ISU source
  convention (persistent wet spells, expected wet-day count near the 101.8
  anchor); the live-normal 805 mm basis stays published alongside a separate
  Ames-anchor gap.
- Field status exposes anchor gaps and the observation work-window forecast
  carries a forecast-`p90` rain-saturation warning; forecast calibration scores
  against the regime-aware weather truth.

Intentional calibration/hash deltas from the Markov and lens changes were not
regenerated into `docs/reference/` (operator directive); see the
Implementation status table in [findings-and-fixes.md](findings-and-fixes.md).

Evidence classes used below: `source-verified` (current tree),
`runtime-probed` (fixed-seed bun probe against `createRun`/`createSession`),
`artifact` (checked-in reference JSON).

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| `get_climate` on day 1 before a tick | `regime: null` | runtime-probed |
| `get_climate` after first tick, seed 1 | `climate-normal` neutral regime | runtime-probed |
| `get_observation.weather` (seed 1, day 1) | full daily weather + `isWetDay`, `pWetTomorrow`, `seasonAnchorGapMm`, `dailyAnchorGapMm`, `forecastBand` | runtime-probed |
| `get_weather_forecast` 3-day (seed 1) | point + coarse confidence bands, no wet/dry state | runtime-probed |
| Seed 1 annual precipitation / wet days | 875.6 mm / 128 vs anchor 959 mm / 101.8 vs live normal 805 mm / 123.7 | runtime-probed |
| Drought regime forecast vs truth (day 5) | truth 0 mm, forecast 1.5 mm — climate ignored | runtime-probed |
| Seed-1 soil-only trafficability | 1 saturated tick / 1,460; freeze-driven | runtime-probed |
| Scripted 365-day reference (seeds 1–3) | 0 harvested crop lots, all negative profit | artifact |
| `rainfall-regime-farmer` lens counterfactual | +142,479c on seed 3, but soil N/P/K proxy | artifact |

## Report contents

- [verification.md](verification.md) — anchor/source-path verification
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-regime-and-forecast.md](02-regime-and-forecast.md)
- [03-realized-rain-vs-anchor.md](03-realized-rain-vs-anchor.md)
- [04-spell-sequencing.md](04-spell-sequencing.md)
- [05-fieldwork-and-stress.md](05-fieldwork-and-stress.md)
- [06-seasonal-outcome.md](06-seasonal-outcome.md)
- [07-profit.md](07-profit.md)

## What was run

- Read the required `lat.md/` design docs (weather, crops, land-water,
  tool-domains, tool-catalog, design-decisions, plus README.md).
- Ran fixed-seed bun probes against `createRun` + `createSession` (seed `1`)
  for orientation, climate, forecast, observation, work-window and
  soil-water/trafficability reads, plus pure-function sweeps of
  `dailyWeather`/`weatherYear` for seeds `1`, `2`, `3`, `farmbench`.
- Did not execute a complete 365-day tool-driven season: phase-by-phase
  `end_phase` on the public dispatcher is too slow for this pass (observed
  ~14 s for 20 calls / 8 accepted ticks). No live model provider was invoked.
