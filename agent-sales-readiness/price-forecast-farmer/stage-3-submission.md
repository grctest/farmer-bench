# Stage 3 — Submission

Does `createForecastSubmission` accept a price forecast with an interval and persist it with live callers?

## Intent (docs)

[[lat.md/marketing-channels#Marketing plans]]: `createForecastSubmission` "captures price forecasts for later error analysis" and plans record intent. [[lat.md/information-programs#Information dating]] supplies date arithmetic so a forecast's target day and staleness are explicit. The persona submits a price forecast with an interval for a future day, then expects it to be retained and scored.

## Reality (code)

**The function is live, not dead.** `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:201-254`) is validated and returns a `ForecastSubmission`; its live caller is `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1069-1076`). The handler appends the submission to `info.forecastSubmissions` and a projected `state.forecasts` record, each capped by `FORECAST_SUBMISSION_LIMIT = 500` (`marketing-plan.ts:21`, handler `:1084-1095`). `state.forecasts` is otherwise only checked by `assertForecasts` (`engine/state/invariants-sensing-marketing-water.ts:75`), i.e. write-only outside the observation/calibration readers. A `FORECAST_SUBMISSION_LIMIT` cap and a typed id (`FC-<year>-<day>-<n>`, `:1070`) make this a real, bounded record.

**What is missing is exactly the price and the interval.** The input object is `{ id, clock, targetYearIndex, targetDay, variable, value }` (`:201-208`); the returned record is `{ id, submittedAt, targetYearIndex, targetDay, variable, value }` (`:246-253`). No `lower`, `upper`, `interval`, `crop`, `commodity` or `priceCents` field exists at any point. The only validation branches are weather ranges (`:229-245`). The handler's description states forecasts are "scored later against the deterministic weather record and never change farm physics" (`:1012-1013`).

**Date handling works.** `targetAbsolute < currentAbsolute` is rejected (`:221-225`); target day must be 1–365 (`:215-220`), using the fixed 365-day calendar ([[lat.md/information-programs#Information dating]]).

**Plan target price is a separate, inert field.** `record_marketing_plan` (`:922`) parses crops with optional `targetPriceCentsPerUnit` (`:183-215`), validated by `normalizeMarketingPlanCrop` (`marketing-plan.ts:46-61`). It is never read by a sale or score (see Stage 6).

## Runtime evidence

No probe possible (Stage 1). The live caller chain `submit_forecast → createForecastSubmission → info.forecastSubmissions / state.forecasts` is static fact; the absence of interval fields is a type/shape fact.

## Works / broken / missing

- **Works:** bounded, dated, validated persistence with a live tool caller; passed target dates are rejected.
- **Broken:** no price variable reaches the function; no interval is accepted or stored, despite the doc's "price forecasts with intervals".
- **Missing:** crop/commodity identity on a submission and any link from a submission id to a later sale.

## Fixes

See F-01, F-03 in [findings-and-fixes.md](findings-and-fixes.md).
