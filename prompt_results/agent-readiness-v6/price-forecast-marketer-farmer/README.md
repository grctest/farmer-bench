# The price-forecast marketer farmer — audit report

Prompt: `prompts/scenario-prompts/44-price-forecast-marketer-farmer.md`
Audited: 2026-12-29
Method: **source-first / source-only**. No `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe was run (probe requires explicit operator authorization). Evidence classes used: `source-verified`, `committed-artifact`, `historical`. **Runtime behaviour is not re-probed.**

## Verdict

**Partially functional**

- **Technical support: partially supported.** The forecast-driven seller's whole tool surface exists, is registered once per name, is reachable in the public registry, and routes to real engine state: `get_market_prices`, `manage_markets`, `get_observation`; `get_advice`/`buy_sensor`/`subscribe`/`get_subscriptions`/`get_value_of_information`; `submit_forecast`/`get_forecast_calibration`; `record_marketing_plan`/`set_marketing_plan`/`get_marketing_plan`; the opt-in report-day rhythm (`advanceMarketRhythmNight`, `stepMarketPrices`, `seasonalMarketFactor`); and the sale/forward/elevator/direct paths with engine-derived quotes, caller-price rejection and one-posting settlement. It is **not** fully functional: forecast accuracy has no economic consumer, forecast IDs collide after the 400-row retention cap, and no fixed-seed lane exercises accurate-vs-inaccurate forecasts sold around a report day.
- **Economic result: not verifiable.** No authorized fixed-seed 365-day run was executed. Source analysis finds no channel from forecast accuracy to cash, contract pricing, advice pricing, marketing-plan grading or NAV. The only information→settlement seam is `ADVICE_SALE_PRICE_CAP_BPS` (100 bps on a delivered price signal). Generic reference profitability is not this persona's viability.

Seed / ruleset / opening / horizon: no run was executed, so none is claimed. The canonical opening is ruleset `realism_v1`, `$100,000` starting cash, 365-day horizon, seed supplied by the caller (`--seed 1` is only an example). All stated evidence below is `source-verified` unless labelled otherwise.

## Key current findings

| Id | Severity | Status | Headline |
|---|---|---|---|
| PFM-01 | Critical | **resolved** | Forecast retention is now 400 (`FORECAST_SUBMISSION_LIMIT`), matching the `assertForecasts` invariant. |
| PFM-02 | High | open | Forecast accuracy is descriptive only: nothing reads `forecastCalibrationReport` to price, sell, grade a plan, or score NAV. |
| PFM-03 | Low | **resolved** | `buy_sensor` rejects duplicate and `quantity > 1` purchases. |
| PFM-04 | Low | open | A same-day forecast target is accepted and scored at that day's close (same-day scoring loophole). |
| PFM-07 | Medium | **resolved** | `buildObservation` now projects `forecastSubjects`/`forecastCount`/`forecastSpreadPct` via `state.forecasts`. |
| PFM-08 | High | open | No fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day; the persona lane is a `proxy` lot-value seed and does not run the loop. |
| PFM-09 | Medium | new | Forecast IDs come from the capped array length (`FC-y-d-<len+1>`), so after 400 retained rows same-day submissions reuse an ID and fail the duplicate-id invariant. |
| PFM-10 | Low | new | `submit_forecast` description names `subject_id`, but only `subjectId` is admitted by the closed schema. |
| PFM-11 | Low | new | `get_advice` price topic supports `crop_id`, but the description never names it, so the default is corn. |
| PFM-12 | Low | new | `haul_load`/`schedule_delivery`/`settle_elevator` (domain `logistics`) are outside `DRY_RUN_DOMAINS`; the elevator sale chain cannot be previewed though `sell_spot` can. |
| PFM-13 | Low | new | `get_market_prices` returns raw `MarketState`, including up to 3,650 `closeHistory` rows and all contracts. |
| PFM-14 | Low | new | Marketing plan keeps only the latest revision; no revision history. |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

- [stage-1-orientation.md](stage-1-orientation.md) — prices, calendar, cash bids, weight advice, observation
- [stage-2-information.md](stage-2-information.md) — advice, sensors, subscriptions, value of information
- [stage-3-forecasts.md](stage-3-forecasts.md) — forecast submission, validation, retention, calibration
- [stage-4-marketing-plans.md](stage-4-marketing-plans.md) — plan aliases, revisions, coherence grade
- [stage-5-timing.md](stage-5-timing.md) — report rhythm, market stepping, seasonal factor, shocks, competitors
- [stage-6-execution.md](stage-6-execution.md) — spot, forward, elevator, direct, delivery windows, collections
- [stage-7-profit.md](stage-7-profit.md) — information spend, sale accounting, receivables, NAV reconciliation

## Verification and method

- [verification.md](verification.md) — anchor resolution, evidence classes, what was and was not run.
- Source tree state: current working copy; all 43 prompt-cited `src/...#symbol` anchors resolve.
- `prior/` and `probes/` (if present) were not touched.

