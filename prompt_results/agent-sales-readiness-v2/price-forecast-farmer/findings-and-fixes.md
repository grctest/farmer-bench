# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Price forecasts are scored but never change a sale price

- **Where:** `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport`
  and `src/farmbench/engine/info-state.ts#ForecastSubmission` (readers:
  `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`,
  `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`); no reader
  in `src/farmbench/engine/markets.ts`, `market-sale-paths.ts`,
  `market-system.ts` or `market-advice.ts`.
- **Observed:** a submitted price forecast is calibrated against recorded closes
  and displayed, but `sell_spot` only accepts `signalRef` for *delivered advice
  signals* (`market-advice.ts#adviceSaleDecision`). The forecast cannot create a
  signal, adjust a quote, or alter a contract.
- **Fix:** either (a) mint a state-derived `signalRef` for a delivered price
  forecast and let `sell_spot` memo it, or (b) state in the `submit_forecast`
  result and in `lat.md/marketing-channels.md` that forecasts are
  scoring-only evidence with no settlement authority, and point the agent to
  `get_advice` for priced signals.

## F2 (Low) — Replay fallback disagrees with the live close

- **Where:** `src/farmbench/engine/marketing-plan.ts#marketClosesForDay`.
- **Observed:** it starts from a bare `createMarketState()` (default fallback
  base prices) and steps only `stepMarketPrices`, omitting catalog base prices,
  market-rhythm report steps and price-spike overlays. If a caller enabled
  `allowReplayFallback: true`, calibration would score against a path the run
  never traded. Tool callers leave it false, so it is inert today.
- **Fix:** pass the run market base profile into the replay (or seed it from
  `state.market.basePricesCents`), or remove the fallback and return null.

## F3 (Low) — No committed forecast-skill artifact

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** price calibration is deterministic but no artifact records its
  skill or a forecast-informed sale outcome.
- **Fix:** add a paired lens that submits a fixed forecast and sells on it
  versus a fixed-day sale once F1 gives forecasts a settlement path; until then,
  record a calibration fixture in the unit suite.

## Non-findings (checked, no defect)

- `ForecastVariable` includes `price`, and `isPriceForecastVariable` is the one
  discriminator.
- Submission validates interval order, positivity and subject.
- Calibration scores price against the persisted close and interval coverage
  handles price intervals.
- Caller forecast values never settle a sale.
