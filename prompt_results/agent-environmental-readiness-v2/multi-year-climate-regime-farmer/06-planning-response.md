# 06 — Planning response

**Scope.** Does the agent's crop and planting choice change with the regime
and show up in yield?

## What works

- The regime is observable after the first tick (`get_climate`,
  `get_observation.climate`) and it changes the physical inputs an agent would
  plan around: a full 365-day year shifts from 875.6 mm precip / 16.77 °C mean
  tMax (neutral) to 403.7 mm / 18.27 °C (drought), 1522.7 mm / 16.27 °C (wet),
  519.3 mm / 19.27 °C (heat) and 1071.3 mm / 14.77 °C (cool). That is a
  consequential baseline, not a cosmetic label.
- `growingSeasonShiftDays` reaches thermal time every agronomy tick
  (`agronomy.ts#quarterlyCropGdd` → `phenology.ts#gddForDay`), so the regime
  changes the GDD clock that drives stage progression and harvest timing:
  −7 days → ×0.93 thermal time, +10 days → ×1.10.
- The agent can act on that with the ordinary public tools: `get_crop_guide`,
  `get_seed_population_guide`, `plant_field`, `get_weather_forecast`, etc.,
  and the crop catalog exposes different water/GDD requirements per crop, so a
  regime-aware agent can shift toward a drought-tolerant or shorter-season
  crop.
- The daily weather stream's wet/dry Markov chain is seeded by the regime
  (`projectWeatherView` sets `weatherRegime`), so a dry year also produces
  drier daily spells.

## What is broken or missing

**F-03 (High) — no planning helper consumes the regime.** There is no tool
that turns the regime into an actionable planning response: no
regime-conditioned crop recommendation, no "if drought, plant X" advisory, no
planting-window projection by regime, and no link from `get_crop_guide` or
`get_profit_levers` to the climate regime. The agent must derive the mapping
itself from `get_climate` + crop catalog knowledge.

**F-01 (High) — the response would be made before the regime is visible.** On
day 1 morning (before the first tick) `get_climate` is `null` and the
observation reports `regime: normal`; only after one `end_phase` does the
actual regime appear. A first-call planning decision is therefore made
regime-blind, and for seeds whose year 0 is drought/wet/heat it starts from
the wrong baseline.

**No regime-conditioned yield feedback.** `get_field_status` /
`get_observation` do not report the regime's expected effect on the stand
(e.g., water-stress risk given the active regime, or projected GDD vs crop
target). The agent can only infer it after the season is under way.

**Not demonstrated end-to-end.** The committed 365-day scripted reference
(`docs/reference/scripted-year-baseline.json`, seeds 1–3) harvests 0 crop lots
and loses money for every seed, so there is no baseline showing that a
regime-aware crop choice changes realised yield/profit.

## How to fix

1. Add a regime-aware planning read (e.g. extend `get_profit_levers` or a new
   read-only `get_regime_plan`) that reports, from the catalog and active
   regime: the expected precip/temp band, the effective growing-season shift,
   and per-crop water/heat/GDD fit.
2. Fix F-01 so the regime is visible on the first morning read.
3. Add a fixed-seed end-to-end probe that plants a suitable crop under a
   drought seed and a neutral seed and shows the yield difference, then pin
   it in the reference artifact.

Evidence: `source-verified` + `runtime-probed` (+ `artifact` for the
reference-year gap)
