# Stage 6 — Forecast-driven sale — price-forecast farmer

**Status: GAP — no sale path reads a forecast submission.**

## What works
- An agent can act on a forecast as a decision: read the calibration, then choose when to call `sell_spot`. `sell_spot` settles at the engine quote through `spotQuoteForLot`. (**source-verified**)
- Advice signals do have a bounded sale bridge (`adviceSalePriceMultiplier`), but that is a different information channel (see the advice pack). (**source-verified**)

## Broken / missing
- `forecastSubmissions` readers are limited to info-state/info-economy/info-value (`engine/info-state.ts`, `tools/registry/info-economy.ts`, `tools/registry/info-value.ts`); `sell_spot` reads only `signalRef` (`tools/registry/markets-tool-sell-spot.ts:129-155`), not a forecast id. Marketing plans are explicitly intent records (`lat.md/marketing-channels.md#Marketing plans`). (**source-verified**)
- The named suspect seam is therefore only half-resolved: price forecasting is live, but the "forecast-driven sale" loop the prompt describes has no tool or state seam. (**source-verified**)

## Fix
- Add a bounded `sell_on_forecast` tool that resolves a fresh submission's target day/price against `spotQuoteForLot` and returns an enabling suggestion or a scheduled sale — never a caller-set price — or relabel the mechanic as measurement-only in `lat.md`.

## Evidence
- `engine/info-state.ts#ForecastSubmission`; `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` signalRef path; absence of any forecast consumer in sale paths (source-verified search).
