# Findings and fixes

Severity-ranked, source-verified against the current codebase. **No tests were run; no fixed-seed dispatcher probe was run; no live model/LLM API was invoked.** Every finding cites a file/symbol pair plus its live-caller chain (or the absence of a writer/caller established by repo-wide grep). Static evidence only.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| F1 | **HIGH** | Public tool schema and closed dispatch validation cannot submit forecast intervals (`p10`/`p90`) |
| F2 | **HIGH** | Weather calibration scores against a different truth basis than the run/observation (regime & year not threaded) |
| F3 | **MEDIUM** | Persisted forecast "resolution" seam is dead — observation `resolved`/`error`/`intervalHit` never populate |
| F4 | **MEDIUM** | Duplicate forecast ids past the 400-record cap; doc says 500, code says 400 |
| F5 | **LOW** | Duplicate exported `ForecastVariable` name with different members (partially resolved since prior audit) |
| F6 | **LOW** | `ForecastInterval.variable` optional and dropped by coarsening/publication |
| F7 | **LOW** | Weather scoring branch not exhaustive (rain-indicator fallback) |
| F8 | **LOW** | Submitted forecast skill has no decision or score consequence |
| F9 | **LOW** | `forecastSkillPct` difficulty knob is stored/validated but unwired |

---

## F1 — HIGH: Public tool schema and dispatch validation cannot submit forecast intervals

- **Where:** `src/farmbench/tools/registry/info-economy.ts#submit_forecast` reads `input['p10']`/`input['p90']` (`:1266-1288`) and `createForecastSubmission` validates them (`engine/marketing-plan.ts:363-380`), but `src/farmbench/tools/input-schema-fallbacks.json` lists `submit_forecast` keys **without `p10`/`p90`**. `tools/registry.ts#fallbackInputSchema` (`:435`) → `#mutationToolArgKeys` (`:392`) → `TOOL_REGISTRY` (`:844`) build the provider `inputSchema` from those keys; `tools/registry.ts#VALIDATION_ARG_KEYS` (`:638`) also omits them, and `validationSchemaFor(domain, true)` (`:260`, `additionalProperties:false`) is enforced by `runner/tool-validation.ts#validateToolArgs` (`:252,290`), called from `runner/dispatcher.ts:1362`.
- **Live-caller chain:** `submit_forecast` handler → `p10/p90` reads at `:1266-1288` are unreachable from any agent call, because provider schemas omit the properties and dispatch rejects extra keys. `lat.md/weather.md#Forecasts` and `lat.md/marketing-channels.md#Marketing plans` promise interval submission and coverage scoring.
- **Why it matters:** an AI agent can submit only point forecasts. `forecastCalibrationReport.intervalCoverage` / `forecastIntervalCoverage` (covered by `info-economy.ts:1343,1390` and `info-value.ts:158`) score **no submitted intervals** in a normal run (coverage `null`). The prompt's core test — "a metric that cannot change a decision is a finding" — applies: the interval-coverage metric is inert through the documented path.
- **Fix:** add `p10`/`p90` (and a `subject_id` alias) to the generated `submit_forecast` key table in `input-schema-fallbacks.json`, regenerate its TS companion, and give `submit_forecast` an explicit `schemaWithExtraArgs('submit_forecast','observe',{p10:…,p90:…})` (pattern: `tools/registry/schema-extras.ts#schemaWithExtraArgs`, used in `field-work.ts:298` etc.); regenerate `src/farmbench/api-manifest.json` if needed. Do not rely on the domain-wide migration schema to carry tool-specific keys.

## F2 — HIGH: Weather calibration scores against a different truth basis than the run/observation

- **Where:** `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (`:466`) accepts `climate?` and passes it to `weatherForRunDay` (`:492-497`); `#forecastIntervalCoverageAllVariables` (`:628`) accepts `climate?` and uses it in `weatherAt` (`:651-660`); `engine/weather.ts#forecastIntervalCoverage` (`:1823`) honours `options.climate` (`:1887-1902`). **But no live caller passes it:** `tools/registry/info-economy.ts:1315,1343,1376,1390` and `tools/registry/info-value.ts:152,158,164` call all three with only `(submissions, clock, seed, resolver)`.
- **Live-caller chain / effect:** without `climate`, `weatherForRunDay` (`engine/weather.ts:2034`) resolves the regime via the no-catalog fallback `climateRegimeForYear(seed, yearIndex)` (`engine/weather.ts:1025,1074-1078`: drought <0.12, wet <0.24, heat <0.34, cool <0.45). Live settlement uses the **catalog-driven persisted regime** from `createClimateSystem`/`advanceClimateState` (`engine/weather.ts:1322-1366`; catalog bands neutral .50, drought .12, wet .10, heat .08, cool .06, variable .04) through `weatherForStateRead` (`:2125`). Skill metrics therefore score forecasts against a different weather sequence than the farm experienced in non-neutral years. Additionally, `tools/registry/observe.ts:555` publishes bands from `forecastWeatherWithConfidence` with **no `field`/`climate`/`yearIndex`** (truth = `dailyWeather(seed, targetDay)`, year-0 baseline; `weather.ts:647-648`), while `tools/registry/field-work-advisory.ts:198-216` passes `climate`/`yearIndex` — three different truth bases (published band, advice band, scored realized value).
- **Fix:** thread `state.climate` and the climate catalog used by `createClimateSystem` into every calibration/coverage call in `info-economy.ts` and `info-value.ts`, and into the `truthResolvers` of `forecastIntervalCoverageAllVariables`. Make `get_observation` pass `ForecastFieldOptions` with `climate`/`yearIndex` so the published band shares the settlement regime. Keep `settlementInput:false` advisory basis unchanged.

## F3 — MEDIUM: Persisted forecast "resolution" seam is dead

- **Where:** `src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes` (`:3393-3424`) reads `resolvedYearIndex`/`resolvedDay`/`realizedValue`/`error` from `state.forecasts`; live caller `engine/observe.ts:4113` feeds observation forecast ids/outcomes (`:2749-2762`, `:4691-4704`), and `engine/observe-views.ts:1998-2010` publishes `forecasts[].resolved`/`error`.
- **No writer:** `state.forecasts` is written only by `tools/registry/info-economy.ts#submit_forecast` (`:1327-1335`) via `tools/registry/info-records.ts#toForecastRecordState` (`:146-177`), which sets none of the resolution fields. Repo-wide grep for `resolvedYearIndex|realizedValue` in `src/farmbench` finds only the type (`engine/state/sensing-state.ts:99-101`), the invariant checks (`engine/state/invariants-sensing-marketing-water.ts:324-349`) and these readers — no mutation site.
- **Why it matters:** `lat.md/marketing-channels.md#Marketing plans` promises "Forecasts remain pending until the target day's market close is recorded," but `get_observation` can never show a forecast as resolved, realized value/error always null, and `resolvedCount` always 0. Real scoring happens only on-the-fly in `get_forecast_calibration`. An agent checking "was each forecast scored" through observation is misled.
- **Fix:** add a night settlement step (after `recordMarketClose` in the market/rhythm night system) that writes all resolution fields together for closed target days — `resolvedYearIndex`/`resolvedDay`, `realizedValue` (recorded close for price; `weatherForRunDay(..., climate)` for weather), `error`, retaining `p10`/`p90` for `intervalHit` — or delete the dead fields/readers and document that calibration is read-tool-only.

## F4 — MEDIUM: Duplicate forecast ids past the cap; doc/code mismatch

- **Where:** `src/farmbench/tools/registry/info-economy.ts:1292` builds `id: FC-${year}-${day}-${(info.forecastSubmissions?.length ?? 0)+1}`; `:1312` and `:1335` slice both `forecastSubmissions` and `state.forecasts` to `FORECAST_SUBMISSION_LIMIT`. `engine/marketing-plan.ts:41` sets the limit to **400** (prior audit said 500). `lat.md/marketing-channels.md#Marketing plans` still says the read tool keeps the newest **500** submissions.
- **Why it matters:** at the cap the length stays 400, so every further submission gets suffix `401`, producing duplicate ids across `info.forecastSubmissions`, `state.forecasts` and `ForecastErrorRecord.id` (`marketing-plan.ts:517`) — corrupting per-id calibration attribution.
- **Fix:** allocate with `nextSequenceAfter('FC', info.forecastSubmissions ?? [], …)` (`src/farmbench/core/ids.ts#nextSequenceAfter`, used in `engine/value-added-processing.ts:1055`, `engine/automation-assets.ts:179`, `engine/farm-security.ts:352`) or a persisted high-water mark; never derive an id from a capped array. Update the doc parenthetical from 500 to 400 (or link the symbol only).

## F5 — LOW: Duplicate exported `ForecastVariable` name with different members

- **Where:** `engine/info-state.ts#ForecastVariable` (`:129-134`: tMaxC, tMinC, precipMm, rainProbability, price) vs `engine/weather.ts#ForecastVariable` (`:187`: `keyof WeatherForecast['confidence']` = tMinC, tMaxC, precipMm, et0Mm, solarMj, windMs, relativeHumidityPct).
- **Live path:** correct — `tools/registry/info-economy.ts:18-22` and `engine/marketing-plan.ts:7,9,332` import the price-inclusive `info-state` union; `parseForecastVariable` (`:240-265`) maps price aliases and `isPriceForecastSubject` (`:1221-1234`) gates the subject. **Neither type is exported by `public/engine.ts` / `engine-production.ts` / `api-manifest.json` any more** (grep: no matches) — the prior audit's public-barrel claim is no longer true. Internal importers can still pick the wrong union; the weather union's four extra members cannot be submitted.
- **Fix:** rename the weather type `WeatherForecastVariable`, or define one canonical union in a leaf module re-exported by both. If `et0Mm`/`solarMj`/`windMs`/`relativeHumidityPct` should be submittable, extend `ForecastVariable`, `parseForecastVariable` and `createForecastSubmission` together.

## F6 — LOW: `ForecastInterval.variable` optional and dropped by coarsening/publication

- **Where:** `engine/weather.ts#ForecastInterval` (`:180-185`) marks `variable?`; `forecastInterval` (`:1751-1769`) emits it only when passed (all seven live calls in `forecastWeatherWithConfidence:707-728` pass it); `tools/registry/observe.ts#coarsenForecastInterval` (`:118-128`) and `engine/observe-alerts.ts#publishedBand` (`:2081-2087`) drop it.
- **Fix:** make `variable` required on `ForecastInterval`, fill from the confidence-map key, and propagate through coarsening/publication; or split a required-identity engine type from a display-only published band type.

## F7 — LOW: Weather scoring branch not exhaustive

- **Where:** `engine/marketing-plan.ts#forecastCalibrationReport:498-507` handles `tMaxC`/`tMinC`/`precipMm` explicitly and scores every other non-price variable as the rain indicator (`weather.precipMm > 0 ? 100 : 0`). With the current 5-variable union only `rainProbability` lands there, so it is latent; a new variable would silently inherit rain semantics. `forecastIntervalCoverageAllVariables:658-659` has the same rain fallback for its weather truth resolver.
- **Fix:** use an exhaustive `switch` over the single shared submission union that throws or explicitly skips on an unhandled variable; mirror it in the coverage truth resolvers.

## F8 — LOW: Submitted forecast skill has no decision or score consequence

- **Where:** `info.forecastSubmissions` is read only by `tools/registry/info-economy.ts#submit_forecast`/`#get_forecast_calibration`, `tools/registry/info-value.ts` and observation. `engine/marketing-plan.ts#evaluateMarketingPlan` (`:257-329`) never reads it; `lat.md/scoring.md` describes only NAV. Engine-generated forecasts *do* affect decisions (`tools/registry-work-order-harvest.ts#forwardHarvestForecastMinC:208-228` gating frost harvest; `tools/registry/field-work-advisory.ts:198-255`), and paid `get_advice` signals move `sell_spot` within 100 bps (`engine/market-advice.ts#adviceSaleDecision:485`, `#adviceSalePriceMultiplier:521`; consumers `markets-tool-sell-spot.ts:703-712`, `registry-work-orders.ts:994`) — but neither is a `submit_forecast`.
- **Fix:** either feed calibration into `evaluateMarketingPlan`/advisory standing, or state explicitly in `lat.md/marketing-channels.md#Marketing plans` that submitted forecasts are a self-assessment readout with no settlement effect.

## F9 — LOW: `forecastSkillPct` difficulty knob is stored/validated but unwired

- **Where:** `engine/run-config.ts:290` stores `forecastSkillPct` from the difficulty tier (standard/hard/stress = 65/45/25, `runner/difficulty.ts:48,59,71`); `engine/state/invariants-advanced-systems.ts:523` validates it. No engine consumer uses it: `forecastErrorScale` (`engine/weather.ts:1746`) is fixed at `0.05 + 0.12*horizonDays`, and the provider/observation forecast path does not read it. `lat.md/runner-scripts.md` publishes it as a difficulty "forecast skill" tier.
- **Fix:** wire `forecastSkillPct` into forecast band width / provider perturbation, or relabel it as metadata in the docs so it is not read as a live skill guarantee.

---

## Suspected seam verdict (from the prompt)

**Not confirmed.** The prompt suspected a price forecast might be submitted through the wrong `ForecastVariable` type or scored without a realized market close. Source shows:
- the live submission imports the price-inclusive union from `info-state.ts` (`info-economy.ts:18-22`, `marketing-plan.ts:7`);
- `submit_forecast` requires a crop subject with a positive quote (`isPriceForecastSubject`, `info-economy.ts:1221-1234`) and `createForecastSubmission` requires positive cents with a subject (`marketing-plan.ts:381-391`);
- scoring resolves **only recorded closes** — `cachedPriceResolver(..., allowReplayFallback=false)` (`marketing-plan.ts:127-129`), and `forecastCalibrationReport` skips when `realized === null` (`:489`);
- 3650-day close history (`markets.ts:38`) and `PRICE_HISTORY_MAX_DAYS = 3650` (`marketing-plan.ts:44`) comfortably cover a 365-day horizon.

The real defects are F1–F4 (and the latent F5–F9).

## Resolved since prior audit

The prior report in this folder (historical lead only) listed F1–F6. Current status:

- **Prior F1 (duplicate ids at the 500 cap): NOT resolved, changed shape.** Still `length + 1` ids (`info-economy.ts:1292`); cap is now 400 (`marketing-plan.ts:41`), and the doc still says 500 — a new doc/code mismatch (current F4).
- **Prior F2 (two `ForecastVariable` types reach the public barrel): PARTIALLY RESOLVED.** Neither type is exported by `public/engine.ts`/`engine-production.ts`/`api-manifest.json` any more, and the live submission path uses the correct price-inclusive union. The internal duplicate name/member mismatch remains, downgraded to LOW (current F5).
- **Prior F3 (weather calibration ignores climate): PARTIALLY RESOLVED at the signature level, NOT at call sites.** `forecastCalibrationReport` and `forecastIntervalCoverageAllVariables` now accept `climate?` and thread it into `weatherForRunDay`/`forecastIntervalCoverage` (`marketing-plan.ts:471,492-497,633,651-660`, `weather.ts:1813-1815,1887-1902`), but **all four live callers still pass no climate/catalog** (`info-economy.ts:1315,1343,1376,1390`; `info-value.ts:152,158,164`). Still live as current F2.
- **Prior F4 (non-exhaustive weather branch): NOT resolved** — same rain-indicator fallback (current F7).
- **Prior F5 (no engine consequence): NOT resolved** — `evaluateMarketingPlan` and scoring still ignore submitted forecasts (current F8).
- **Prior F6 (`ForecastInterval.variable` optional): NOT resolved** — still optional, and coarsening drops it (current F6).

New findings not in the prior audit: current F1 (provider/dispatch schema omits `p10`/`p90`), F3 (dead persisted resolution seam), F9 (unwired `forecastSkillPct`), and the 500→400 doc mismatch folded into F4.
