# Findings and fixes

Severity: **Critical** blocks the persona's core loop or corrupts published evidence;
**High** blocks a documented mechanic or misstates value; **Medium** reachable but wrong
or unobservable; **Low** provenance/evidence debt.

All findings are `source-verified` unless marked **probe** (lightweight pure-function
probe, no test suite, no full season).

---

## F1 (Critical) — A price forecast has no settlement path

- **Where:** `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` and
  `#forecastCalibrationReport`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
  (`submit_forecast`, line 1191); `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`.
- **Live-caller chain / evidence:** every engine consumer of `ForecastSubmission` is in
  `marketing-plan.ts`; `state.forecasts` is read only by `observe.ts`, `observe-views.ts`,
  `observe-alerts.ts` and `invariants-sensing-marketing-water.ts`. `sell_spot`
  (`markets-tool-sell-spot.ts#sellSpotToolEntries`) reads only an advice `signalRef`
  through `market-advice.ts#adviceSaleDecision`; `market-system.ts` contains no forecast
  or marketing-plan reference; `scoring.ts` has no forecast/plan/infoNetwork bucket
  (`NAV_BUCKET_PRODUCERS`, line 193; `ENVIRONMENTAL_QUALITY_PRODUCERS`, line 514).
  `submit_forecast` posts no ledger entry (`info-economy.ts`, lines 1309–1335).
- **Observed:** forecast accuracy never changes a sale price, a contract, a limit fill,
  cash, receivables, NAV or buyer standing. The best an agent can do is manually time a
  sale or type a limit price itself from its forecast. The marketing plan's
  `targetPriceCentsPerUnit` (`info-state.ts`, line 116) is stored and displayed but read
  by no execution path.
- **Impact:** the forecast-driven-selling tech tree is a scored journal. The persona's
  edge is unreachable from the system; the only priced information input is paid advice
  (capped at 1%).
- **Fix:** choose one of:
  - (a) mint a state-derived `signalRef` from a delivered price forecast (freshness
    window, subject match, `capBps <= ADVICE_SALE_PRICE_CAP_BPS`) and accept it in
    `sell_spot`, `place_limit_order`, and HTA/basis rails, memoing the applied forecast;
  - (b) declare forecasts scoring-only in the `submit_forecast` description, delete the
    forecast-driven persona claims, and add an explicit `forecast_limit_order` tool that
    derives a limit from `p50` bounded by `p10`/`p90`.
  Either way add a forecast lever to `PROFIT_OPPORTUNITIES` and reserve a persona slot in
  `PERSONA_CRITICAL_OPPORTUNITY_IDS` (`observe.ts`, line 134).

## F2 (High) — The persona's committed counterfactuals are caller-valued proxies

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens`
  (lines 718–744) and the `price-forecast-farmer` lens (lines 1157–1160);
  `src/farmbench/validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES` (lines 63, 106–112),
  `#personaLotLane` (lines 140–171), `#directValueSeamProblems` (lines 198–224).
- **Live-caller chain / evidence:** `marketLens` stuffs a synthetic corn lot and sets
  `market.corn` to 530 vs 315 cents, then runs the sale steps; it never invokes
  `submit_forecast`. `personaLotLane` injects `valueCents: 150_000` vs `20_000` and runs
  only `end_phase`; the seam string
  `forecast.forecastCalibrationReport via state-derived close` passes the gate because
  `isStateDerivedSeam` only checks the `forecast.` prefix and the gate inspects step args,
  not the transform that writes the caller value.
- **Observed:** both artifacts report a positive careful-minus-control delta that has
  nothing to do with forecast accuracy. They would pass identically for any persona.
- **Impact:** published validity evidence for this persona is misleading; a reader would
  conclude the forecast seam is priced and exercised.
- **Fix:** replace with a paired lane that (i) submits a fixed forecast through
  `submit_forecast`, (ii) sells via `place_limit_order` using the forecast-derived limit
  in one arm and a fixed-day spot sale in the other, and (iii) records the cash delta.
  Until F1 is fixed, mark the persona `not-evaluated` rather than `proxy: true` with a
  forecast seam label.

## F3 (Medium) — Same-day hindsight forecasts are scored perfectly

- **Where:** `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`
  (lines 355–359 allow `targetAbsolute === currentAbsolute`) and
  `#forecastCalibrationReport` (line 480 skips only `targetAbsolute > currentAbsolute`).
- **Evidence (probe, seed 1):** corn closes day 1–5 are `502, 497, 500, 511, 515`. At
  Night of day 1, after the close is recorded, a `price` forecast for day 1 with value
  502 and interval [492, 512] reports `verified: 1, MAE: 0` (forecast 502, actual 502).
  The close is recorded at the end of the evening phase by
  `market-system.ts#createMarketSystem` (lines 512–517), before Night.
- **Impact:** any agent can make its calibration look perfect by forecasting today at
  Night (or after the close). Once F1 gives forecasts any value, this becomes an exploit.
- **Fix:** reject `targetAbsolute <= currentAbsolute` in `createForecastSubmission`, or
  require the matching `MarketCloseHistoryRecord` to have been recorded after the
  submission's tick before scoring.

## F4 (Medium) — Forecast ids duplicate at the 400-entry retention cap

- **Where:** `src/farmbench/tools/registry/info-economy.ts` line 1292
  (`FC-<year>-<day>-<length+1>`) with the fixed-length slices at lines 1309–1312 and
  1327–1335; rejected by
  `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts`
  (unique ids) through `dispatcher.ts#invokeToolCore` (line 1620).
- **Evidence (probe, seed-independent):** after 400 retained submissions the ids are
  unique; two more submissions on day 201 leave 400 records but only 399 unique ids,
  the last two both `FC-0-201-401`.
- **Impact:** at the cap the retention scheme stops sliding and every further forecast is
  rejected with `INVARIANT_VIOLATION` for the rest of the run.
- **Fix:** allocate the suffix from a persisted high-water mark
  (`core/ids.ts#nextSequenceAfter`) or from the maximum existing suffix.

## F5 (Medium) — A >10-year target passes the tool and fails the invariant

- **Where:** `marketing-plan.ts#createForecastSubmission` (no upper bound on
  `targetYearIndex`) versus `invariants-sensing-marketing-water.ts#assertForecasts`
  (`horizonDays <= 3650`); `marketing-plan.ts#PRICE_HISTORY_MAX_DAYS = 3650`.
- **Evidence (probe, seed 1):** a target of year 11, day 1 from year 0, day 1 yields
  `horizonDays = 4015`.
- **Impact:** a well-formed-looking call returns `VALIDATION_ERROR` with
  `reason: INVARIANT_VIOLATION` and no actionable field, instead of a clear range error.
- **Fix:** validate the 3650-day bound in `createForecastSubmission` and return a
  `VALIDATION_ERROR` naming `targetYearIndex`/`targetDay` and the maximum.

## F6 (Medium) — The public resolution seam has readers but no writer

- **Where:** `src/farmbench/engine/state/sensing-state.ts#ForecastRecordState`
  (lines 88–103); readers `observe-alerts.ts#resolvedForecastOutcomes` (line 3393), the
  horizon alert (lines 3283–3301), `observe.ts` lines 221–230 and 4113,
  `observe-views.ts` lines 1998–2010; writer: none.
- **Live-caller chain / evidence:** `toForecastRecordState`
  (`info-records.ts`, lines 146–177) writes no resolution fields, and `submit_forecast`
  only appends. `assertForecasts` requires the four resolution fields to be all-or-none
  if present.
- **Observed:** `resolvedForecastOutcomes` is always empty, `resolved` is always false,
  `resolvedCount` and `spreadPct` are always 0, and a forecast past its horizon alerts
  forever because the alert never sees a resolution stamp.
- **Impact:** the agent gets no feedback on which forecasts have resolved inside the
  observation; the only resolution view is `get_forecast_calibration`'s error list.
- **Fix:** stamp resolution from the same Night pass that records the close (or lazily on
  calibration read), or remove the fields and the four dead readers.

## F7 (High) — The bounded sales projection is empty on the opening farm

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  (lines 1248–2040, called by `observe-views.ts` line 5338 → `observe.ts` line 4353);
  `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT` (4),
  `#SALES_SLICE_CHAR_BUDGET` (900), `#SALES_SLICE_PRUNE_ORDER`, `#boundSalesSlices`
  (lines 82–92).
- **Evidence (probe, seed 1, opening state, no ticks):** the unbounded projection is
  6,674 characters across `saleableLots`, `buyerStanding`, `assetSales`, `elevator`,
  `buyerTerms`; the live bounded call returns `undefined`, so
  `buildObservation(state).sales` is absent. After one real `submit_forecast` call the
  unbounded projection is 6,919 characters and the bounded result is still `undefined`.
  `boundSalesSlices` deletes whole slices in prune order until the JSON fits; with a
  4-lot inventory it deletes every slice.
- **Observed (secondary, same function):** forecast rows are sorted by **id** and kept
  first four (lines 1980–1983), ids are lexicographic (`FC-0-1-1` < `FC-0-10-2`), rows
  omit target day and unit, and the slice's single `enablingTool` falls back to
  `get_advice` when no advice signal exists (lines 1986–1993).
- **Impact:** the agent never sees saleable lots, buyer standing, elevator capacity,
  marketing plan or forecast rows in the observation. For a forecast-led seller this
  removes both the inventory side and the forecast side of the decision, leaving only
  direct tool calls.
- **Fix:** raise the budget above the measured payload (or bound per slice instead of
  deleting slices), add `targetYearIndex`/`targetDay`/`unit` per forecast row, sort by
  target date descending, use per-row enabling tools, and move `marketing` behind
  `saleableLots` in the prune order.

## F8 (Medium) — Difficulty's `forecastSkillPct` is persisted but never consumed

- **Where:** `src/farmbench/runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS`
  (65/45/25) → `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 290) →
  `RunConfigState.forecastSkillPct` (`advanced-systems-state.ts`, line 50), validated by
  `invariants-advanced-systems.ts` (line 523). No reader exists.
- **Observed:** weather forecast error is a fixed `0.05 + 0.12 * horizonDays`
  (`weather.ts#forecastErrorScale`), independent of difficulty, and no advice or
  calibration path reads the knob.
- **Impact:** a claimed difficulty lever is cosmetic; a price-forecast farmer gains
  nothing from a different difficulty setting except capital and event frequency.
- **Fix:** thread `forecastSkillPct` into `forecastWeatherWithConfidence`/advice noise
  (with a golden review), or remove it from the tier config and docs.

## F9 (Low) — Documented forecast cap is 500, code is 400

- **Where:** `lat.md/marketing-channels.md#Marketing plans` (line 59) versus
  `src/farmbench/engine/marketing-plan.ts#FORECAST_SUBMISSION_LIMIT` (line 41).
- **Evidence:** `grep` shows the constant is 400 and the invariant imports it; the
  `lat.md/.cache` parse of an older source records 500, i.e. the doc tracked an earlier
  revision.
- **Fix:** update the doc to 400 (or restore 500 and re-check the invariant).

## F10 (Low) — The price replay fallback is dead and would diverge from the live close

- **Where:** `src/farmbench/engine/marketing-plan.ts#marketClosesForDay` (lines 58–81),
  reached only when `allowReplayFallback` is true (`#realizedMarketPriceCents`,
  `#cachedPriceResolver`); no caller passes true.
- **Evidence:** it starts from `createMarketState()` (default profiles) while the run opens
  with catalog base prices (`scenario.ts`, lines 643–660, 781), and it omits price-spike
  overlays (`market-system.ts`, lines 476–511) and market-report repricing
  (`market-rhythm.ts`, line 234).
- **Impact:** latent only. If enabled, it would score forecasts against a path the run
  never traded.
- **Fix:** seed it from the run's `basePricesCents` and replay the same overlays, or remove
  the fallback and return `null` without a recorded close.

## F11 (Low) — Weather calibration ignores the live climate regime and heat-dome uplift

- **Where:** `src/farmbench/tools/registry/info-economy.ts` lines 1315–1320 and
  `info-value.ts` lines 152–163 call the calibration without `climate`; the heat-dome
  uplift requires `events` and `tick` (`weather.ts`, lines 2098–2121).
- **Impact:** on a non-neutral persisted regime or a heat-dome day, the scored weather
  actual is not the weather the agent experienced. Price scoring is unaffected.
- **Fix:** pass `state.climate`, `state.events` and `state.clock.ticks` through both
  calibration tools.

## F12 (Low) — Two tool names write one marketing plan, and no lever points at forecasts

- **Where:** `record_marketing_plan` (`info-economy.ts`, line 1097) and
  `set_marketing_plan` (`info-value.ts`, line 71) wrap the same handler.
- **Evidence:** `infoValueToolEntries` spreads the `recordMarketingPlan` definition
  under a second name.
- **Impact:** duplicate verbs for one action; neither `PROFIT_OPPORTUNITIES` nor the
  observation names `submit_forecast`.
- **Fix:** register one name (or alias explicitly in the description), and add the
  forecast lever (F1).

## F13 (Low) — A market-report day rewrites the recorded evening close

- **Where:** `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`
  (line 234) called from `finance-system.ts#createFinanceSystem` (line 187) at Night.
- **Evidence:** `recordMarketClose` filters the existing same-day record and re-pushes
  post-report `pricesCents` (`markets.ts`, lines 81–97); the evening close was recorded
  by `market-system.ts` earlier in the same day.
- **Impact:** a forecast for a report day is scored against a price produced after the
  evening sale window; the close history no longer distinguishes "evening quote" from
  "post-report price".
- **Fix:** record the report repricing under a distinct key/tick or apply it to the next
  day's opening prices.

## F14 (Low) — The one-day spot/close lag is undocumented

- **Where:** `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 864) reads
  `state.market.pricesCents`; `stepMarketPrices` runs on the completed evening phase
  (`market-system.ts`, lines 469–475); `sell_spot` is evening-only
  (`markets-tool-sell-spot.ts`, line 131).
- **Impact:** a spot sale on day D settles at day D−1's close, while a Night limit order
  sees day D's close. An agent forecasting day D's close cannot capture it with a day-D
  spot sale, and no doc says so.
- **Fix:** document the lag in `lat.md/events-markets.md#Markets and prices` and the sale
  tool description; define forecast targets as the next executable spot session.

---

## Checked, no defect

- `ForecastVariable` (info-state) includes `price`, and `isPriceForecastVariable` is the
  single discriminator for validation, calibration and interval coverage.
- A price submission requires a crop subject and a positive value, and an interval must
  be ordered, contain the point and stay positive.
- `forecastCalibrationReport` scores price against the recorded close when the live
  resolver is supplied, and `forecastIntervalCoverageAllVariables` covers price intervals.
- `stepMarketPrices` is the real evening close authority, and `recordMarketClose` has
  live callers (`createMarketSystem`, `advanceMarketRhythmNight`).
- Caller-supplied sale prices are rejected (`sell_spot`), ignored (`settle_elevator` lot
  path, `place_limit_order` execution), or preview-only (`settle_elevator` legacy
  calculator); the forecast's realized value comes only from the engine resolver.
