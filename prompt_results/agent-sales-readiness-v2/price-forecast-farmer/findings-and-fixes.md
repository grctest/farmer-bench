# Findings and fixes — price-forecast farmer

Severity-ranked; **source-verified** with live-caller chains. No probes
claimed (operator override). The prompt's weather-only suspect seam is
**stale** — see F-07-0. + = proposed new regression, − = preserve.

## F-07-0 — Resolved suspicion (no fix) — Price forecasts exist

`ForecastVariable` includes `'price'` (`engine/info-state.ts:133`),
`createForecastSubmission` validates it (`marketing-plan.ts:332`),
`submit_forecast` accepts it with intervals (`info-economy.ts:1067`), and
calibration scores it (`marketing-plan.ts:417`). Prompt §3.2/§4 weather-only
hypothesis does not match current source or lat.

## F-07-1 — High — Forecast "actual" replay diverges from the live traded close

- **Evidence.** Actuals come from
  `engine/marketing-plan.ts:56#marketClosesForDay` replaying
  `createMarketState()` defaults through `stepMarketPrices`. Live closes
  additionally reflect catalog base overrides (`markets.ts:390`), the
  `price_spike` overlay (`engine/market-system.ts:367-381`) and
  market-rhythm report steps (`advanceMarketRhythmNight`). No persisted
  close history exists (`MarketState` has only `lastClose`,
  `markets.ts:54`). Callers of the replay: `forecastCalibrationReport:410`,
  `forecastIntervalCoverageAllVariables:518`, both calibration tools.
- **Impact.** In catalog/spike/report runs, forecasts are graded against
  closes the agent could not trade at; skill scores are silently wrong.
- **Fix.** Persist bounded nightly closes on market state (e.g.
  `closeHistory` ring, ≤3650 entries, written in `createMarketSystem` on
  new close `market-system.ts:346`) and resolve actuals from it in
  `realizedMarketPriceCents`/`cachedPriceResolver`
  (`marketing-plan.ts:92,107`), falling back to replay only for pre-history
  targets. Alternatively thread the run's catalog bases + spike/report
  replay into `marketClosesForDay` — persistence is the honest fix.
- **Proposed regression.** + test: catalog corn base overridden ≠500, run
  live ticks past target day, submit price forecast ⇒ calibration
  `actual` equals the live `pricesCents.corn` recorded on that evening.
  − default-profile no-spike run: replayed actuals unchanged.

## F-07-2 — Medium — No forecast→sale linkage or reporting (by design, undocumented at sale surface)

- **Evidence.** No outlet accepts a forecast reference (06); `sell_spot`
  `signalRef` resolves advice only (`market-advice.ts:458`) and a forecast
  id fails `UNKNOWN_ID` with no hint; `evaluateMarketingPlan`
  (`marketing-plan.ts:228`) ignores `targetPriceCentsPerUnit`.
  `assertForecastNotSettlementInput` (`weather.ts:159`) bars settlement use.
- **Fix (choose).** (a) Add optional `forecastRef` to `sell_spot` that
  changes no price but echoes forecast value/target, realized effective
  price and error in result + ledger memo (mirroring `adviceSaleMemo`);
  score plan targets in `evaluateMarketingPlan`. Or (b) keep design and
  relabel lat/prompt "forecast-driven selling" as manual timing, with the
  sale tools naming `submit_forecast` in their descriptions.
- **Proposed regression.** + (a): sell with `forecastRef` ⇒ result carries
  forecast vs effective-price error, proceeds identical to no-ref sale.
  − (b): docs only; test that forecast id as `signalRef` still fails closed.

## F-07-3 — Medium — Pooled calibration aggregates mix units

- **Evidence.** `forecastCalibrationReport:463-490` averages absolute/
  squared errors and bias across price (¢), temperatures (°C), precip (mm)
  and rain probability (%).
- **Fix.** Add per-variable aggregates (`byVariable`) in
  `marketing-plan.ts#forecastCalibrationReport` and prefer them in tool
  surfaces; keep pooled fields only when a single variable is present, or
  deprecate with a `mixedUnits:true` flag.
- **Proposed regression.** + test: mixed price+weather submissions ⇒
  per-variable MAE correct, pooled field absent/flagged. − single-variable
  reports byte-identical.

## F-07-4 — Medium — Interval coverage surfaces disagree; observation drops intervals

- **Evidence.** `get_forecast_calibration`/`submit_forecast` report
  weather-only coverage (`info-economy.ts:1214,1254`,
  `intervalCoverageScope:'weather'`) while `get_value_of_information`
  reports all-variables (`info-value.ts:141`);
  `toForecastRecordState` (`info-records.ts:148`) drops `p10`/`p90`, so the
  observation marketing slice (01) cannot show them.
- **Fix.** Use `forecastIntervalCoverageAllVariables` in both calibration
  tools (keep legacy field for compat); carry `p10`/`p90` in
  `ForecastRecordState` mapping and the marketing slice.
- **Proposed regression.** + test: due price forecast with interval ⇒ both
  tools report identical all-variable coverage. − weather-only runs
  unchanged.

## F-07-5 — Low — Engine submission drops intervals; interval sanity minimal

- **Evidence.** `createForecastSubmission` input (`marketing-plan.ts:303`)
  lacks `p10`/`p90`; tool spreads them on afterwards
  (`info-economy.ts:1172`). Tool checks only finite + `p10≤p90` (`:1147`),
  not value∈interval or price-interval positivity.
- **Fix.** Add `p10`/`p90` to the engine input with the same validation
  (finite, ordered, price ⇒ >0, value inside when all three present);
  tool passes through instead of spreading.
- **Proposed regression.** + engine test: interval persists via
  `createForecastSubmission`; inverted/out-of-band interval throws.
  − tool behavior unchanged.

## F-07-6 — Low — Price subjects gated by hard-coded default profiles, not run catalog

- **Evidence.** `isPriceForecastSubject`/`priceForecastSubjects`
  (`marketing-plan.ts:82-89`) key off `DEFAULT_PRICE_PROFILES`; tool
  rejects others with the allowed list (`info-economy.ts:1097-1106`).
- **Fix.** Gate on the session catalog's crop ids intersected with profiles
  (context already carries catalog in tools), keeping profile-less crops
  rejected with a clearer reason.
- **Proposed regression.** + test with injected catalog crop lacking a
  default profile ⇒ explicit rejection reason names the missing profile.
  − all 19 default subjects remain forecastable.

## Verified-good

Price variable end-to-end (02); deterministic evening-close generation
(05); caller-price rejection on sales (07); honest settlement bar (06/08).
