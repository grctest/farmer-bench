# Stage 8 — Settlement and evidence — price-forecast farmer

**Status: Measurement loop settles in data; published cash proof is a spot-price proxy.**

## What works
- `submit_forecast` persists a real, scoreable record; `get_forecast_calibration` returns MAE/RMSE/bias against replayed closes. That is a real state mutation, though not a cash settlement. (**source-verified**)
- Committed artifact: lens row `price-forecast-farmer` seed 3 `deltaCents:15453, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('price-forecast-farmer','market.corn price',530,315)` + `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1069-1072`): it never calls `submit_forecast` or `get_forecast_calibration` and publishes no `proxy` flag. A dead forecast channel passes. (**source-verified** + **committed-artifact**)
- No fresh dispatcher season probe this sweep (no bun); the cash delta is a spot-price counterfactual, not forecast-driven. (**boundary**)

## Fix
- Add a forecast-led paired counterfactual on a profitable seed that submits a price forecast before a timed sale; mark proxy lanes and regenerate the artifact.

## Evidence
- `tools/registry/info-economy.ts#submit_forecast`, `#get_forecast_calibration`; `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens` at `:1069`; `docs/reference/scripted-year-baseline.json#lensCounterfactuals`.
- Design anchor: `lat.md/validity.md`, `lat.md/marketing-channels.md#Marketing channels#Marketing plans`.
