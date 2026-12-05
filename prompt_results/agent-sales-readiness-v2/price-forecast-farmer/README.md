# Price-forecast farmer — audit index

Prompt: `prompts/sales-prompts/07-price-forecast-farmer.md` (§§1–6).
Evidence: **source-verified** only. **No runtime re-probe** (operator override
beats the prompt's `--seed 1` probe instruction); no tests/scripts/providers.
Where the prompt's suspected seam is stale, this audit says so from source.

## Verdict (separate axes)

- **Technical: CONDITIONAL PASS (measurement) / FAIL (forecast-driven
  settlement).** Contrary to the prompt's suspect seam, price forecasts are
  real: `ForecastVariable` includes `'price'`, submissions persist with
  intervals via the tool, and calibration scores them against replayed
  evening closes. But a forecast can never move a sale price or even be
  referenced by one — forecasts are measurement-only by explicit design
  (`assertForecastNotSettlementInput`), and the replayed "actual" can diverge
  from the live close the agent actually traded at.
- **Economic: FAIL as a priced edge, PASS as a scorekeeping tool.** The only
  way a forecast changes proceeds is the agent's own timing (sell before/
  after the target day at the then-current engine close) — legitimate agency,
  but the engine neither rewards forecast quality in price nor reports
  forecast-vs-realized-sale error. Pooled MAE mixing cents/°C/mm/% further
  blunts the signal.

## Common trace

Registry (`tools/registry.ts:143#infoValueToolEntries`, info-economy entries)
→ schema/availability (`phase:'*'` submit/calibration tools) → handler
(`submit_forecast`, `get_forecast_calibration`,
`get_value_of_information`) → engine (`createForecastSubmission`,
`forecastCalibrationReport`, `stepMarketPrices` replay) → Night (evening
close in `createMarketSystem`) → observation (`marketing` slice) → ledger
(none — forecasts post nothing; sales post via `sell_spot`) → NAV/standing
(via the timed sale only) → invariants (`assertForecasts`). Sale-side chain
see supply-shock README.

## Documents (prompt §3 stages 1–8)

1. `01-orientation.md` — submission tools + intervals visible
2. `02-forecast-variables.md` — `ForecastVariable` incl. price (seam stale)
3. `03-submission.md` — `createForecastSubmission` + p10/p90 tool layer
4. `04-calibration.md` — `forecastCalibrationReport`, pooled metrics
5. `05-price-path-link.md` — `stepMarketPrices` close vs replay divergence
6. `06-forecast-driven-sale.md` — no forecastRef on any sale outlet
7. `07-caller-price-rejection.md` — forecast value ≠ sale price
8. `08-settlement-and-evidence.md` — timing-only landing

`findings-and-fixes.md` — severity-ranked, exact file/symbol fixes, proposed
± regressions with live-caller chains.

Lat read (§1): `marketing-channels.md#Marketing plans`,
`information-programs.md`, `precision-agronomy.md`, `validity.md`, plus
`events-markets.md` (prices) and project `README.md`.
