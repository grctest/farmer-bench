# Stage 5 - Submission

Verdict: **works** with one calibration-integrity gap: a same-day target is accepted.

## What the stage promises

An agent can submit and score a price forecast from the public tool surface
under a fixed seed.

## What the code does

- `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1157-1315`):
  - parses subject/variable, validating a price subject with a positive market
    quote (`isPriceForecastSubject`, 1183-1196);
  - resolves target year/day/horizon (1197-1215) and value/interval (1216-1246);
  - builds the record with `createForecastSubmission` (1256-1272), which rejects
    an invalid date, a passed target, a non-finite value, a malformed interval
    and out-of-range weather values (`src/farmbench/engine/marketing-plan.ts:331-440`);
  - appends to `info.forecastSubmissions` and `state.forecasts`, both capped at
    `FORECAST_SUBMISSION_LIMIT` = 500 (1274-1303; marketing-plan.ts:41);
  - returns the calibration report and interval coverage immediately
    (1282-1314).
- Price truth: `cachedPriceResolver(state.market?.closeHistory)`
  (`marketing-plan.ts:126-151`) reads the recorded close for the exact target day
  and returns null until it exists.
- Live caller: the tool is registered in `infoEconomyToolEntries`
  (`src/farmbench/tools/registry.ts:145`).

## What works

- Price and weather submissions go through the same validated record.
- A price forecast with an unknown/zero-quote subject is rejected with the
  allowed subject list (info-economy.ts:1184-1196).

## What is missing

- `createForecastSubmission` rejects only `targetAbsolute < currentAbsolute`
  (marketing-plan.ts:350-357), so a forecast for the current day is accepted
  even though today's weather is already realized and published in the
  observation. An agent can submit a perfectly accurate same-day "forecast" and
  inflate its calibration metrics. FC-03.

Runtime: **not re-probed**.
