# Stage 1 — Orientation

**Question:** can the agent see the forecast submission tools and any published intervals
before planning a sale?

**Docs read:** `lat.md/information-programs.md` (forecasts, value of information),
`lat.md/tools.md` (observations), `lat.md/tool-catalog.md` (info group),
`lat.md/marketing-channels.md#Marketing plans`.

## What works

- `submit_forecast` is registered in the information-economy group at order 84 with
  `phase: '*'` (`src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`).
  It has no `available(state)` predicate, so it is advertised on every farm, every phase.
- `get_forecast_calibration` (order 84.5) and `get_value_of_information` (order 85.5,
  `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`) are the read side,
  and both are also `phase: '*'`.
- The agent can read the raw price path it is forecasting: `get_market_prices` returns
  the whole `MarketState`, including `closeHistory`
  (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 19), and
  `get_spot_quote` returns the authoritative pre-sale quote
  (`src/farmbench/tools/registry/quotes.ts#getSpotQuote`).
- The observation's `v6.forecast` block is always published with
  `basis: 'advisory-forecast'`, `settlementInput: false`, the forecast subjects, a count
  and `enablingTool: 'get_forecast_calibration'`
  (`src/farmbench/engine/observe.ts#v6ObservationViews`, lines 688–695).

## What is broken or missing for an AI agent

1. **No engine-published price intervals exist to orient on.** The only price intervals
   are the agent's own submissions (`p10`/`p90` in
   `src/farmbench/engine/info-state.ts#ForecastSubmission`). Weather bands are published
   (`src/farmbench/engine/observe-alerts.ts#publishedForecastBand`), price bands are not.
   This is defensible for a no-oracle benchmark, but it means "published intervals before
   planning a sale" is weather-only in practice.
2. **The observation never names `submit_forecast`.** The `v6.forecast` block names only
   `get_forecast_calibration`; `get_value_of_information` names `submit_forecast` only in
   its `pricing.forecast` row (`src/farmbench/tools/registry/info-value.ts`, line 207).
3. **No profit-opportunity lever for forecasts.** `PROFIT_OPPORTUNITIES` has levers for
   spot, contract, hedge, advice and market-rhythm sales
   (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`), but none for
   submitting a price forecast, and `PERSONA_CRITICAL_OPPORTUNITY_IDS`
   (`src/farmbench/engine/observe.ts`, line 134) reserves no slot for this persona.
4. **The marketing slice can point at the wrong tool.** In
   `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (lines 1986–1993)
   the slice's single `enablingTool` falls back to `get_advice` whenever no advice signal
   exists, even when the slice is showing a marketing plan and forecast rows.
5. **The whole sales projection is pruned to nothing on the opening farm.** Each sales
   slice is capped at `SALES_SLICE_LIMIT = 4` rows and the whole projection at
   `SALES_SLICE_CHAR_BUDGET = 900` characters
   (`src/farmbench/engine/observe-views-slices.ts`, lines 41–48). `boundSalesSlices`
   deletes whole slices in `SALES_SLICE_PRUNE_ORDER` = `buyerTerms`, `marketing`,
   `contracts`, … until the JSON fits (lines 51–69, 82–92).
   **Probe (seed 1, opening state, no ticks):** `buildSalesObservationSlices(state,
   false)` returns 6,674 characters across `saleableLots`, `buyerStanding`, `assetSales`,
   `elevator` and `buyerTerms`; the live bounded call returns `undefined`, and
   `buildObservation(state).sales` is absent. After one `submit_forecast` call the
   unbounded payload is 6,919 characters and the bounded result is still `undefined`.
   So the agent sees no saleable lots, no buyer terms and no forecast rows at all. Even
   if the budget were raised, the four forecast rows are sorted by forecast id, not by
   target date (lines 1980–1983), and the row shape omits the target day and the unit
   (`id`, `topic`, `subjectId`, `forecastValue`, `p10`, `p90`, `horizonDays`, `resolved`,
   `error`).
6. **`market:forecastSubjects` only exists when market rhythm is enabled.** It is copied
   into the `marketReport` label object, which is built only when
   `marketRhythm !== undefined` (`src/farmbench/engine/observe.ts`, lines 4258–4273).

## How to fix

- Add a `forecast_submission` lever to `PROFIT_OPPORTUNITIES` and reserve it for the
  sales persona in `PERSONA_CRITICAL_OPPORTUNITY_IDS`.
- In `buildSalesObservationSlices`, give the marketing slice a per-row
  `enablingTool` (`submit_forecast` for pending rows, `get_forecast_calibration` for
  scored rows), include `targetYearIndex`/`targetDay`/`unit`, sort newest-target first,
  and move `marketing` behind `saleableLots` in `SALES_SLICE_PRUNE_ORDER` (or reserve one
  row for it).
- Re-size the sales budget: either raise `SALES_SLICE_CHAR_BUDGET` above the measured
  payload, or truncate each slice's rows instead of deleting whole slices, so the agent
  keeps at least the saleable lots and buyer terms.
- Publish the `v6.forecast` enabling tools as `[submit_forecast, get_forecast_calibration]`
  instead of a single string.
- Add the forecast-subject read to the `marketReport` projection regardless of whether
  market rhythm is enabled.
