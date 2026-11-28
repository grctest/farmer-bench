# Stage 1 — Orientation — price-forecast farmer

**Status: WORKS for submission tools; the agent's own forecast content is not in a plain observation.**

## What works
- `submit_forecast` (`tools/registry/info-economy.ts:1020-1178`) and `get_forecast_calibration` (`:1180-1222`) are registered dispatcher tools; their descriptions advertise the five variables, price subject requirement and replayed-close scoring. (**source-verified**)
- `get_value_of_information` (`tools/registry/info-value.ts#infoValueToolEntries`) and `get_advice` expose price signals that can move a spot sale (see the advice pack). (**source-verified**)
- Design anchor: `lat.md/information-programs.md` (forecasts and intervals are priced information), `lat.md/precision-agronomy.md`.

## Broken / missing
- `forecastSubjects` / subject counts are attached only inside `marketReport`, which is populated when market rhythm is enabled (`engine/observe.ts:153,583,1891-1895,2650-2653`). A plain observation does not recall the agent's own price target. (**source-verified**)

## Fix
- Surface the latest price submission (variable, subject, value, p10/p90, target day) unconditionally in the sales observation slice with an enabling tool.

## Evidence
- `tools/registry/info-economy.ts#submit_forecast`, `#get_forecast_calibration`; `tools/registry.ts` registers both via `infoEconomyToolEntries`; `engine/observe.ts#buildObservation` marketReport block.
