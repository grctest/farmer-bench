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

## Implementation status

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | Pre-existing in tree: `src/farmbench/engine/marketing-plan.ts#forecastSkillBps`, consumed by `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (`forecastSkillBps`, `forecastSkillMultiplier`), plus `#calibratedPriceTargets` seeding `record_marketing_plan` targets; `lat.md/marketing-channels.md` documents both seams | `tests/unit/price-forecast-marketer-farmer-v6.test.ts` PFM-02 proves an accurate price forecast raises `sell_spot` net revenue above the engine quote while an inaccurate forecast matches it. |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/marketing-plan.ts#resolveForecastRecords` (new); wired into `src/farmbench/engine/market-system.ts#createMarketSystem` Night pass after the close is recorded; `src/farmbench/engine/observe.ts#v6ObservationViews` `resolvedCount` now counts `resolvedYearIndex`/`resolvedDay` rows | `tests/unit/price-forecast-resolved-outcomes.test.ts`: after a day-3 price forecast and four `advance_one_day` calls, `state.forecasts[0]` has `resolvedYearIndex: 0`, `resolvedDay: 3`, numeric `realizedValue`/`error`; observation `v6.forecast.resolvedCount === 1`; the horizon alert skip condition now matches; a future forecast stays pending. |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` now retains the newest forecast rows (`forecasts.slice(0, 2)`) when the marketing slice is compacted under the 12,000-char budget instead of erasing them; `marketing` is in `SALES_SLICE_FLOOR`. | `tests/unit/price-forecast-resolved-outcomes.test.ts` observes `sales.marketing.forecasts[0]` with `resolved: true` after the forecast resolves, proving the interval survives budgeting at sale time. |
| F-04 | Medium | Implemented and verified | `lat.md/tool-catalog.md#Info, compliance, and systems` and `lat.md/information-programs.md#Advice and rumours` now name `submit_forecast` / `get_forecast_calibration` and `resolveForecastRecords`; `src/farmbench/engine/observe.ts#v6ObservationViews` publishes `submitForecastTool: 'submit_forecast'` beside `enablingTool` | `bunx lat check` passes; `tests/unit/price-forecast-resolved-outcomes.test.ts` asserts the observation's `v6.forecast` block and tool presence. |
| F-05 | Low | Implemented and verified | Pre-existing in tree: `includeErrors` in `READ_ARG_ALLOWLIST` (`src/farmbench/tools/registry.ts`) and `get_forecast_calibration` handler (`src/farmbench/tools/registry/info-economy.ts`) | `tests/unit/price-forecast-resolved-outcomes.test.ts` asserts the exported schema exposes `includeErrors`; `tests/unit/engine/forecast-skill-auditor-fixes.test.ts` F-02 invokes `get_forecast_calibration { includeErrors: true }` with `OK`. |
| F-06 | Low | Implemented and verified | Pre-existing in tree: `submit_forecast` uses `nextMonotonicSequence('FC-', existingIds)`; `lat.md/marketing-channels.md` says 400, matching `FORECAST_SUBMISSION_LIMIT` | `tests/unit/price-forecast-marketer-farmer-v6.test.ts` PFM-09 proves the 401st row after a 400-row cap gets `FC-0-1-401` with 400 unique retained ids, and PFM-01 asserts the constant is 400. |
