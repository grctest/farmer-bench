# Findings and fixes — price-forecast farmer

Severity order: High (breaks the persona's economic goal), Medium (degrades
observability or state correctness), Low (robustness/documentation).

## F-01 — High — No forecast-driven sale or settlement path

**Evidence**

- `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` writes
  `ForecastSubmission` rows via
  `src/farmbench/tools/registry/info-economy.ts#submit_forecast` (line 1272).
- Live readers of `extendedSystems.infoNetwork.forecastSubmissions` and
  `state.forecasts` are only `submit_forecast`, `get_forecast_calibration`,
  `get_value_of_information`, observation builders, alerts, invariants and the
  transcript delta probe. A full `rg` over `src/farmbench` finds no call from
  `markets-tool-sell-spot.ts`, `marketing-contracts.ts`, `market-advice.ts`,
  `ledger.ts` or `buyer-standing.ts`.
- `sell_spot` prices from `marketPrice` and an optional **advice** `signalRef`
  (`markets-tool-sell-spot.ts` ~lines 178, 270). A forecast id passed as
  `signalRef` returns `NOT_FOUND` / `UNKNOWN_ID`.
- Seed-1 paired probe: identical 100-bu corn lot sold on day 4 evening with and
  without a price forecast produced byte-identical `sell_spot` data and a cash
  delta of 45,087¢ in both sessions.
- `src/farmbench/validity/persona-lanes.ts` (`v6-price-forecast-timing-farmer`)
  only asserts `forecast.forecastCalibrationReport`; there is no sale-mechanic
  scenario covering price forecasts in `SALES_MECHANIC_SCENARIOS`.

**Fix (choose one, then align docs)**

- *Scope-honest option:* state explicitly in `lat.md/marketing-channels.md` and
  the benchmark persona docs that price forecasts are calibration-only and do
  not settle a sale.
- *Live-link option:* extend `place_limit_order`
  (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`) to accept a
  `forecastRef`. Derive a bounded limit price from the persisted submission
  (`value`/`p10`/`p90`) and stamp the resolved limit on the persisted order so
  `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` settles a
  forecast-conditional sale into cash. Bound any forecast-driven price shift
  with a published cap mirroring `ADVICE_SALE_PRICE_CAP_BPS`. Add a paired
  `--seed 1` full-year check to `SALES_MECHANIC_SCENARIOS` proving a different
  cash/NAV outcome.

## F-02 — Medium — `state.forecasts` rows are never resolved

**Evidence**

- `submit_forecast` is the only writer of `state.forecasts`
  (`info-economy.ts:1408`). No system writes `resolvedYearIndex`,
  `resolvedDay`, `realizedValue` or `error`.
- Seed-1 probe: after the day-3 target, `v6.forecast.resolvedCount` stayed `0`
  and `spreadPct` stayed `0`; `sales.marketing.forecasts[*].resolved` is
  therefore always `false`.
- `src/farmbench/engine/observe-alerts.ts` (~lines 3700–3727) skips a forecast
  only once resolved, so the "past its horizon" alert never clears.
- `resolvedForecastOutcomes` (`observe-alerts.ts:3822`) and the tools-doc
  claim in `lat.md/tools.md` (line 41) that resolved outcomes are published are
  therefore dead.

**Fix**

Add a bounded resolution step in the Night market pass (e.g.
`createMarketSystem` after `recordMarketClose`) that, for each unresolved
`state.forecasts` row whose target day is past, resolves the realized value from
`market.closeHistory` (price) or `weatherForRunDay` (weather) and writes
`resolvedYearIndex`, `resolvedDay`, `realizedValue` and `error`. The existing
invariant in `assertForecasts` already accepts that shape. Reuse the same
resolver as `forecastCalibrationReport` so the observation and calibration
agree.

## F-03 — Medium — Sales observation prunes the forecast slice at sale time

**Evidence**

- `src/farmbench/engine/observe-views-slices.ts`: `SALES_SLICE_CHAR_BUDGET =
  900`, `SALES_SLICE_PRUNE_ORDER` places `'marketing'` second, and
  `SALES_SLICE_FLOOR` omits it while keeping `saleableLots`, `assetSales`,
  `parkedOrders`, `customHire`, `elevator`.
- Seed-1 probe after submitting two forecasts with a corn lot in inventory:
  `sales` keys were `saleableLots, gradeDiscountLadder, assetSales, elevator`
  — no `marketing` block, hence no forecast interval visible at sale time.

**Fix**

Make a compact forecast summary a floor slice, or move `marketing` after
`saleableLots`/`elevator` in the prune order, or add the agent's latest price
forecast (subject, value, p10, p90) to the always-present `v6.forecast` block
so it survives budgeting. Re-check the 900-char budget.

## F-04 — Medium — Forecast tools are not discoverable from docs/observation

**Evidence**

- A full `lat.md` grep finds no `submit_forecast` or
  `get_forecast_calibration`; `lat.md/tool-catalog.md` has no info-forecast
  entry.
- `v6.forecast` in `observe.ts` (~line 930) publishes
  `enablingTool: 'get_forecast_calibration'` only; no `submit_forecast`
  opportunity exists in `observe.ts`/`observe-alerts.ts`.
- Seed-1 probe: the tools were present in `availableToolsForState` (520 tools)
  but the observation gave no pointer to the submission tool.

**Fix**

Document both tools in `lat.md/tool-catalog.md` and
`lat.md/information-programs.md`. Add an observation opportunity
`{ tool: 'submit_forecast', ... }` and publish an explicit
`submitForecastTool: 'submit_forecast'` alongside `enablingTool` in the
`v6.forecast` block.

## F-05 — Low — `includeErrors` is dropped by the read-tool schema

**Evidence**

- `get_forecast_calibration` reads `input['includeErrors']`
  (`info-economy.ts:1453`), but `readToolArgKeys`
  (`src/farmbench/tools/registry.ts:352`) does not retain it and the closed
  schema rejects it.
- Seed-1 probe: `invokeTool(session, 'get_forecast_calibration', {
  includeErrors: true })` returned `VALIDATION_ERROR` ("must NOT have
  additional properties"); the no-arg call succeeds with `errors.slice(0, 10)`.

**Fix**

Add `includeErrors` to the read argument allowlist / explicit input schema for
`get_forecast_calibration` (bounded to a maximum page), or remove the dead
handler branch and document that only the first 10 errors are returned.

## F-06 — Low — Forecast id collision at the 400-entry cap and doc cap mismatch

**Evidence**

- Id construction at `info-economy.ts:1373` uses
  `(forecastSubmissions?.length ?? 0) + 1`; retained arrays are sliced to
  `FORECAST_SUBMISSION_LIMIT = 400` (`marketing-plan.ts:41`). After 400 rows,
  new ids repeat `FC-<year>-<day>-401` and `assertForecasts`
  (`invariants-sensing-marketing-water.ts:317`) rejects duplicate ids.
- `lat.md/marketing-channels.md#Marketing plans` says the cap is **(500)**.

**Fix**

Derive a monotonic sequence from the maximum existing suffix (or a persisted
counter) instead of list length. Correct the doc number to the constant.

## Checked and not defective

- `ForecastVariable` includes `'price'`; `isPriceForecastVariable` gates
  validation and scoring (`info-state.ts:129,170`).
- `stepMarketPrices` produces the evening close and `recordMarketClose` retains
  it (`markets.ts:81,582`; `market-system.ts:489,533`).
- Caller-supplied sale prices are rejected (`CALLER_PRICING_IGNORED`) and
  forecast actuals are engine-derived from recorded closes.
- Interval validation rejects inverted or non-positive price intervals.
