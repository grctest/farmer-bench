# Stage 6 - Plans and forecasts

**Persona intent.** Record a coherent marketing plan, submit dated price/weather forecasts, have
them scored against realized market closes, and opt into report-day market rhythm - without a plan
or forecast changing farm physics or becoming a price.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard`; horizon: 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Partially functional.** All four tools plus `manage_markets action=enable` exist and
mutate only their own seams; forecasts never touch prices. But the plan is stored twice with one
validated copy, weather forecasts are scored against a neutral climate rather than the run's
regime, and `submit_forecast`'s provider schema drops the `variable` key.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Record plan | `record_marketing_plan`, phase `*` (night refused) | `infoEconomyToolEntries`, order 83, domain `observe` | validates strategy, crops and notes; `createMarketingPlanRecord` with monotonic revision | writes **both** `infoNetwork.marketingPlan` and top-level `state.marketingPlan` | none | `MarketingPlanState` validated by `assertMarketingPlan`; `infoNetwork.marketingPlan` not validated | observation `marketing.planStatus/targets` reads top-level; `get_marketing_plan` reads infoNetwork | none | `src/farmbench/tools/registry/info-economy.ts#record_marketing_plan` line 1097; `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord` line 198; `src/farmbench/tools/registry/info-records.ts#toMarketingPlanState` line 127 | source-verified |
| Read plan | `get_marketing_plan`, phase `*` | same group, order 83.5 | reads `infoNetwork.marketingPlan` and evaluates it | none | none | same as above | full evaluation | none | `info-economy.ts#get_marketing_plan` line 1166; `marketing-plan.ts#evaluateMarketingPlan` line 257 | source-verified |
| Plan coherence | engine | n/a | acreage match 65%, sale-share sanity 20%, strategy coherence 15%, 0.9 prior-year haircut; grades at 80/55/30 | none | none | none | grade + summary | none | `marketing-plan.ts#evaluateMarketingPlan` line 257 | source-verified |
| Submit forecast | `submit_forecast`, phase `*` | `infoEconomyToolEntries`, order 84 | validates variable, target date (not past), ranges and interval; price needs a subject with a positive quote; appends submission and public record | writes `infoNetwork.forecastSubmissions` and `state.forecasts` | none | bounded by `FORECAST_SUBMISSION_LIMIT` (400 in source; docs say 500) | returns calibration preview | none | `info-economy.ts#submit_forecast` line 1191; `marketing-plan.ts#createForecastSubmission` line 332 | source-verified |
| Forecast calibration | engine | n/a | weather truth via `weatherForRunDay` (no climate); price truth via `cachedPriceResolver(market.closeHistory)`; MAE/RMSE/bias/Brier, per variable, mixed-unit flag | none | none | close history bounded at 3,650 days | `get_forecast_calibration` | none | `marketing-plan.ts#forecastCalibrationReport` line 466; `#forecastIntervalCoverageAllVariables` line 628 | source-verified |
| Read calibration | `get_forecast_calibration`, phase `*` | order 84.5 | builds the same report; `includeErrors` read but not advertised | none | none | none | report | none | `info-economy.ts#get_forecast_calibration` line 1364 | source-verified |
| Market rhythm enable | `manage_markets action=enable`, phase `M/A/E` | `marketRhythmToolEntries`, order 114.0 | stamps the optional seam | `extendedSystems.marketRhythm = { appliedReports: [] }` | `advanceMarketRhythmNight` from finance Night | `MarketRhythmState`; status reads the persisted seam | `marketRhythmAlerts` only when opted in | report steps move market prices, then feed contracts and NAV | `src/farmbench/tools/registry/market-rhythm.ts#manage_markets` line 48; `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` line 183; `#advanceMarketRhythmNight` line 195 | source-verified |
| Report day once | automatic | no tool | applies each report once per year with `appliedReports` keyed `id@yearIndex`, steps prices and base prices, records a close and a notice | `market.pricesCents`, `basePricesCents`, `closeHistory`, `appliedReports`, `appliedReportBps` | finance system Night line 187 | marker prevents replay; notice cap 24/day | `NOTICE-MARKET-REPORT-<id>-<year>` | persistent repricing reaches forward settlement | `market-rhythm.ts#advanceMarketRhythmNight` line 195 | source-verified |

## Trace details

1. **Plan is intent, not authority.** `evaluateMarketingPlan` is a pure read; it never feeds settlement. A plan cannot alter prices or physics.
2. **Duplicate plan authority (CDM-10).** The tool writes the rich record into `extendedSystems.infoNetwork.marketingPlan` and a projected `MarketingPlanState` into top-level `state.marketingPlan`. `assertSensingMarketingWaterState` validates only the top-level copy (`invariants-sensing-marketing-water.ts:76`); `assertInfoNetworkExtendedState` checks subscriptions, a forecast date and advice reads but not the plan. The observation slice (`observe-views.ts:1979`) reads the top-level copy, while `get_marketing_plan` reads the info copy. They are equal today only because one handler writes both.
3. **Forecast physics.** `submit_forecast` writes only the two record seams; no market or crop helper reads submissions. The prompt's "forecasts must not ... silently become prices" is satisfied.
4. **Weather scoring basis (CDM-11).** `forecastCalibrationReport` resolves weather with `weatherForRunDay({ seed, climate, ... })`, but the tool handlers pass no `climate`. The live weather path is `weatherForStateRead`, which applies the persisted climate regime. A run in a non-neutral regime is therefore scored against different weather than it experienced.
5. **Price scoring.** Price forecasts resolve only from `market.closeHistory` (no replay fallback in the tool path), which is exactly the recorded evening close; a target day with no recorded close stays pending. `MARKET_CLOSE_HISTORY_LIMIT` is 3,650 so one year is retained.
6. **Report-day effects.** `advanceMarketRhythmNight` runs once at Night, keyed `id@yearIndex`, moves both `pricesCents` and `basePricesCents` so the evening stepper cannot discard the step, and records a close. Because `createSession` stamps the seam, every provider session has rhythm enabled; a raw `createRun` does not.
7. **Provider surface.** `submit_forecast`'s exported schema contains `subjectId`, `forecastValue`, `target_day`, `horizon_days`, `tMaxC`, `tMinC`, `precipMm`, `p10`, `p90` but not `variable` or `value` (CDM-02). A model must use `subjectId` as the variable or cannot express a price forecast.

## Findings

- **CDM-10 (Medium):** marketing plan stored in two unlinked authorities.
- **CDM-11 (Medium):** weather forecast calibration ignores the climate regime.
- **CDM-02 (Critical, shared):** `submit_forecast` provider schema drops `variable`.

## Not established

- Whether a plan improves any score: it is intent-only by construction, so the economic value is zero in the engine; this is a documentation/UX feature, not a profit lever.
