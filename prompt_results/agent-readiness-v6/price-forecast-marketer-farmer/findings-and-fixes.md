# 44 Findings and fixes (severity-ranked)

Proposals only — no source modified. Each finding: exact file/symbol fix + proposed positive/negative regression (not run).

## F44-1 High — Price-forecast realized prices replay the wrong market

- **Evidence (source-verified):** `marketing-plan.ts#marketClosesForDay:56-79` uses `createMarketState()` defaults; live opening uses catalog bases (`scenario.ts:779`); Night report steps (`market-rhythm.ts#advanceMarketRhythmNight:103-109`) are never replayed; event spikes on live closes (lat events-markets:15) absent from replay. Consumers: `#forecastCalibrationReport:402-425`, `#realizedMarketPriceCents:92-104`.
- **Fix:** thread the live initialization into replay: `marketClosesForDay(seed, yearIndex, day, basePricesCents?, provenance?)` seeded from the same catalog-derived bases the scenario used (persist bases on state at creation — `createMarketState` already stores `basePricesCents`), and apply `advanceMarketRhythmNight` equivalents per day when `state.extendedSystems.marketRhythm` was enabled (record `marketRhythmEnabledBy` + applied report steps, or persist daily closes). Minimal variant: persist a bounded daily-close journal at each evening close (`market.closeHistory`) and score against it, falling back to replay only for pre-session days.
- **Regression (positive):** with catalog base ≠ default for corn, forecast for day 200 scored against close equal to `get_market_prices` close that day (MAE 0 for exact forecast); **(negative):** forecast targeting a report day (90/190/250) uses post-report price, not pre-report close; unknown crop subject still rejected at submit.

## F44-2 High — No accurate-vs-inaccurate forecast counterfactual; accuracy has no cash effect (historical PFM-08)

- **Evidence (source-verified):** `lifecycle-drivers-environmental.ts#marketLens:717-743` + spec :1156-1159 transform opening price only; no `submit_forecast` in lens steps; grep found no consumer of calibration scores in settlement (only readout tools). Advice cap seam is separate (`market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`, applied in sell-spot).
- **Fix:** add a persona lane (in the lens harness or a dedicated scenario driver): three arms on one seed/opening — accurate forecast (+ advice signal purchase) sold Evening after a report day, inaccurate forecast same sale day, no-information control — asserting net-cash ordering is *measured and published* (pass = lane runs and reports deltas, not that accurate wins). Alternatively explicitly label forecast accuracy "descriptive only, no economic seam" in `submit_forecast`/`get_forecast_calibration` descriptions (already partly true) **and** remove the `price-forecast-farmer` lens claim of forecast guidance, renaming arms to price-level transforms.
- **Regression (positive):** lane executes all three arms on a fixed seed and publishes Δcash/ΔNAV with info spend itemised; **(negative):** lane fails closed (not silently pass) when forecast submission or report-day sale is rejected in any arm.

## F44-3 Medium — Price advice is corn-only regardless of forecastable crops

- **Evidence (source-verified):** `market-advice.ts#adviceTopicTruth:238,299` (corn default for price/basis/hta/options/supply_shock), `info-advice.ts:492-493` immediate price truth hard-coded corn. Price forecasts accept all `DEFAULT_PRICE_PROFILES` subjects (`marketing-plan.ts:82-89`).
- **Fix:** thread a crop subject through `get_advice` (new optional `crop/subjectId` arg admitted in schema + fallback keys) into `adviceTopicTruth(state, topic, subjectId)` and `makePendingAdviceRequest.groundedValue/subjectId`; default remains corn for compatibility. Owner: `info-advice.ts#get_advice`, `market-advice.ts#adviceTopicTruth`.
- **Regression (positive):** `get_advice topic=price crop=soybean` stages signal grounded in soybean price, sell_spot soybean with signalRef applies ≤1% vs soybean quote; **(negative):** unknown crop → `VALIDATION_ERROR` before charge; omitted crop preserves corn behaviour bit-identically.

## F44-4 Medium — Report-day steps are transient and excluded from replay

- **Evidence (source-verified):** `advanceMarketRhythmNight` writes `pricesCents` only (`market-rhythm.ts:103-112`); `stepMarketPrices` reads `basePricesCents ?? pricesCents` and overwrites both (`markets.ts:503,537-539`).
- **Fix:** after applying report bps, also fold into `basePricesCents` for affected crops (or into the deviation state) so the step persists into subsequent closes with mean-reversion, matching the "moved prices" notice. Owner: `market-rhythm.ts#advanceMarketRhythmNight`.
- **Regression (positive):** report day+2 close retains a decayed fraction of the step (not zero); **(negative):** double Night pass same day still applies once (appliedReports guard), and non-report crops unchanged.

## F44-5 Medium — Marketing-plan grade measures coherence, not realised price/outcome (misread risk)

- **Evidence (source-verified):** `marketing-plan.ts#evaluateMarketingPlan:228-300` — acreage 65% + sale-sanity 20% + strategy coherence 15%; `targetPriceCentsPerUnit` never compared to market; no sold-quantity/outcome input.
- **Fix:** add outcome fields to the evaluation (realised avg sale price vs target, sold pct vs plannedSalePct from actual sales) **or** rename response fields to `coherenceGrade` with an explicit `measuresOutcome:false` flag and description sentence in `record_marketing_plan`/`get_marketing_plan`. Owner: `marketing-plan.ts#evaluateMarketingPlan`, `info-economy.ts` plan entries.
- **Regression (positive):** plan with target met by actual sales reports outcome match; **(negative):** perfect coherence with target missed reports grade coherent but outcome fields showing miss (no silent conflation).

## F44-6 Low — manage_markets observability losses (alert ids only; OK+null bid)

- **Evidence:** `market-rhythm.ts:52` maps alerts to ids; `:55-62` bid returns OK with `bidCents:null` for unpriced crop.
- **Fix:** return full alert objects in `calendar`; return `UNKNOWN_CROP`/`VALIDATION_ERROR` with `allowed` crops for bid when `cashBidCents` is null.
- **Regression (positive):** calendar alert carries message/severity/due day; **(negative):** bid for `crop=''` → specific rejection, no state change.

## F44-7 Low — Forecast IDs collide at retention cap; truncation silent

- **Evidence:** id from length+1 (`info-economy.ts:1164`), slice(-500) (:1186-1206).
- **Fix:** monotonic persisted sequence in info funds (pattern used by credit `credit_request_seq`), and include `droppedCount` in submit response when slice truncates.
- **Regression (positive):** 501 same-day submissions → all retained IDs unique; **(negative):** calibration `submissions` count remains ≤500 with dropped reported.

## F44-8 Low — Advice multiplier cap computed on wrong base; non-price signals silent

- **Evidence:** `markets-tool-sell-spot.ts:628-635` passes `price` (counterparty quote :242-251) to `adviceSalePriceMultiplier` but applies to `baseEffectivePrice` (settled lot :618-624); multiplier omitted from data when 1 (:828).
- **Fix:** pass `baseEffectivePrice` as the engine-price argument; echo `signalRef/topic/applied:false` when a delivered non-price signal was supplied.
- **Regression (positive):** fresh price signal moves settled price by ≤1% of settled price; **(negative):** basis-topic signal on sell_spot → multiplier exactly 1 and data says so; stale signal still `STALE_ADVICE` pre-mutation.

## F44-9 Low — schedule_delivery past-day silently becomes next year; no inventory binding

- **Evidence:** `logistics.ts:1304-1307` (dueYear rollover), booking validates only bushels>0 + capacity (:1288-1311).
- **Fix:** reject `deliveryDay < clock.day` with `VALIDATION_ERROR` + next-available hint (keep explicit cross-year booking via `deliveryYearIndex` arg); optionally warn (not reject) when bushels exceed elevator-bound inventory for dest.
- **Regression (positive):** future booking unchanged; **(negative):** yesterday booking → specific rejection, no scheduled item, no slot reservation.

## F44-10 Low — "Opt-in" market rhythm is auto-stamped in sessions

- **Evidence:** `dispatcher.ts:440-446` `enableMarketRhythm` in `createSession`; tool/lat wording says opt-in (`market-rhythm.ts:29`, lat events-markets:51 notes the stamp).
- **Fix:** align wording: `manage_markets` description and calendar response should state `enabledBy` (session/auto vs explicit enable vs off) sourced from `session.marketRhythmEnabledBy`/seam presence.
- **Regression (positive):** calendar in a session reports enabled-by-session and upcoming reports; **(negative):** raw run without enable reports disabled and no alerts (hash-default preserved).

## Historical (resolved in current source — not findings)

- **PFM-07:** observation forecast projection present (`observe.ts:2155-2157,3152-3154`); price-subject validation present (`info-economy.ts:1096-1107`); plan alias parity structural (`info-value.ts:66-75`); caller-price rejection present (`markets-tool-sell-spot.ts:223-235`).
