# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied forecast price rejected in favour of the
engine-derived close?

## What the source shows

- The forecast's `value` is the agent's own prediction by definition; it is never
  used as a settlement price. Calibration always compares it with the resolver's
  realized close (`forecastCalibrationReport`), so a caller cannot make its
  forecast "correct" by asserting a price.
- Sale settlement is separate: `src/farmbench/engine/markets.ts#sellSpotLot`
  settles the canonical quote unless the price is state-derived, and
  `IGNORED_SALE_PRICE_ARGS` covers forged sale prices.
- A price forecast subject must exist in the active market for `get_info_value`
  (`isPriceForecastSubject`), so an arbitrary subject is refused.

## Verdict

**Works.** Forecast values are scored against engine truth and can never settle
a sale.

## Evidence

Source-verified: `engine/marketing-plan.ts#forecastCalibrationReport`,
`engine/markets.ts#sellSpotLot`, `engine/marketing-plan.ts#isPriceForecastSubject`.
