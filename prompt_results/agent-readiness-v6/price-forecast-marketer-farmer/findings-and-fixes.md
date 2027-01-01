# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/scenario-prompts/44-price-forecast-marketer-farmer.md`.
Evidence classes: `source-verified` for every current finding. No finding below is `runtime-probed`, `committed-artifact` or `historical` unless labelled.

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

## Summary table

| Id | Severity | Status | Headline |
|---|---|---|---|
| PFM-01 | Critical | resolved | Forecast retention (400) matches the `assertForecasts` invariant (400). |
| PFM-02 | High | open | Forecast accuracy is descriptive only; no cash/terms/NAV consumer. |
| PFM-03 | Low | resolved | `buy_sensor` now rejects a duplicate and a `quantity > 1` purchase. |
| PFM-04 | Low | open | Same-day forecast target accepted and scored at that day's close. |
| PFM-07 | Medium | resolved | `buildObservation` projects `forecastSubjects`/`forecastCount`/`forecastSpreadPct`. |
| PFM-08 | High | open | No fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day; persona lane is a proxy. |
| PFM-09 | Medium | new | Forecast ID derived from capped array length collides after 400 retained rows. |
| PFM-10 | Low | new | `submit_forecast` description names `subject_id`; schema admits `subjectId` only. |
| PFM-11 | Low | new | `get_advice` crop subject (`crop_id`) is undocumented; defaults to corn. |
| PFM-12 | Low | new | `logistics` tools (`haul_load`/`schedule_delivery`/`settle_elevator`) do not accept `dry_run`. |
| PFM-13 | Low | new | `get_market_prices` returns raw `MarketState`, including 3,650 close-history rows. |
| PFM-14 | Low | new | Marketing plan keeps only the latest revision; no revision history. |

---

## PFM-01 — forecast retention vs invariant (Critical, resolved)

- **Current state:** `src/farmbench/engine/marketing-plan.ts#FORECAST_SUBMISSION_LIMIT` is `400`; `src/farmbench/tools/registry/info-economy.ts` slices both `info.forecastSubmissions` and `state.forecasts` with `.slice(-FORECAST_SUBMISSION_LIMIT)`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts` bounds `forecasts.length > FORECAST_SUBMISSION_LIMIT`. The 401st submission keeps both arrays at 400. (source-verified)
- **Guard / regression scenario:**
  - Positive: in a dispatcher test, submit 405 forecasts on a fixed seed; every call is `OK` and the next tick does not throw; the retained arrays are exactly 400.
  - Negative: a state fixture with 401 `state.forecasts` rows must still fail `assertForecasts`.

## PFM-02 — forecast accuracy is descriptive only (High, open)

- **Finding:** `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` is read only by `get_forecast_calibration`, `get_value_of_information`, `buildObservation` and the transcript. It is not imported by `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/market-advice.ts`, `src/farmbench/engine/marketing-contracts.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts` or `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan`. The persona whose stated edge is forecast accuracy earns no cash, no price and no NAV credit. The only information→settlement seam is `ADVICE_SALE_PRICE_CAP_BPS` (100 bps on a delivered price signal from paid advice, not from a forecast). (source-verified)
- **Fix:** either (a) wire accuracy into a bounded, published decision seam — add a `forecastSkillBps(...)` helper in `src/farmbench/engine/marketing-plan.ts` returning a capped basis-point adjustment from `forecastCalibrationReport` and consume it in `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` inside the existing advice cap, or (b) explicitly de-scope the claim in the prompt/lat.md and add a test asserting no economic consumer. Do not leave the claim untested.
- **Regression scenarios:**
  - Positive: a fixed-seed lane with accurate forecasts produces a higher `sell_spot` `netRevenueCents` (within the published cap) than the same sale with inaccurate forecasts.
  - Negative: a no-forecast / no-signal run leaves the sale quote byte-identical to the engine quote (adjustment 0, no leak).

## PFM-03 — duplicate sensor purchase (Low, resolved)

- **Current state:** `buy_sensor` calls `duplicateActiveSensor(activeInstalled, sensor.id, fieldScope, current)` and also rejects `quantity > 1` with `DUPLICATE_SENSOR`; `MAX_SENSORS` bounds the active set. (source-verified)
- **Guard:** positive — a second `buy_sensor` for the same sensor+scope returns `DUPLICATE_SENSOR` with the state unchanged; negative — a different scope (other field) is accepted.

## PFM-04 — same-day forecast accepted (Low, open)

- **Finding:** `createForecastSubmission` rejects only `targetAbsolute < currentAbsolute`. A target of today is accepted, and `forecastCalibrationReport` scores it against the same day's recorded close; an agent at morning/noon can submit the current quote and obtain near-zero error. (source-verified)
- **Fix:** change the check in `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` to `targetAbsolute <= currentAbsolute` (or exclude same-day targets from scoring).
- **Regression scenarios:**
  - Positive: a `submit_forecast` with `targetDay === clock.day` returns `VALIDATION_ERROR` ("target date must be in the future").
  - Negative: `targetDay === clock.day + 1` still validates and later scores.

## PFM-07 — observation forecast projection (Medium, resolved)

- **Current state:** `src/farmbench/engine/observe.ts#buildObservation` (via `v6ObservationViews`) publishes `forecastSubjects`, `forecastCount`, `forecastSpreadPct` (`spreadPct` = max absolute forecast error ×100) and `marketReport` mirrors them under `FORECAST_ADVISORY_BASIS` with `settlementInput:false`. (source-verified)
- **Guard:** positive — after a submission, `get_observation` reports non-empty `forecastSubjects`; negative — a state without `forecasts` emits `count:0` and `spreadPct:0` without throwing.

## PFM-08 — no fixed-seed accurate/inaccurate control lane (High, open)

- **Finding:** `src/farmbench/validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES` contains `v6-price-forecast-timing-farmer`, but it is built with `personaLotLane(...)` which sets `proxy: true`, seeds a `CF-PERSONA-LOT` value (150,000 vs 20,000) and runs only one `end_phase` step. It never calls `submit_forecast`, `manage_markets`, `sell_spot` or `schedule_delivery`, and no runtime-reprobe seam covers forecasts (`RUNTIME_REPROBE_SEAMS` has no forecast entry). (source-verified)
- **Fix:** add a real `personaForecastLane` in `src/farmbench/validity/persona-lanes.ts` whose `steps` actually submit forecasts (accurate vs inaccurate), enable and step a report day, and sell on the sale day; assert the NAV delta and `excludedFromRanking` behave. Also add `forecast.calibration` to `src/farmbench/validity/runtime-reprobe.ts#RUNTIME_REPROBE_SEAMS`.
- **Regression scenarios:**
  - Positive: the lens shows a positive NAV delta from the accurate arm over the inaccurate/no-info arm on a fixed seed.
  - Negative: with the advice/forecast seam disabled, both arms return identical NAV, proving the lane is not a proxy.

## PFM-09 — forecast ID collision after the 400-row cap (Medium, new)

- **Finding:** `src/farmbench/tools/registry/info-economy.ts` builds `id: FC-${state.clock.yearIndex}-${state.clock.day}-${(info.forecastSubmissions?.length ?? 0) + 1}`. Once the retained array reaches 400, the length no longer advances, so the next same-day forecast reuses the previous ID; `assertForecasts` (`invariants-sensing-marketing-water.ts`) rejects duplicate IDs, so the dispatcher returns `VALIDATION_ERROR / INVARIANT_VIOLATION`. (source-verified)
- **Fix:** add a monotonic `forecastSubmissionCount` to `src/farmbench/engine/info-state.ts#InfoEconomyExtension` and increment it in `info-economy.ts#submit_forecast`; build the ID from that counter (e.g. `FC-${count}`) rather than array length. Extend `assertForecasts` to validate the counter if persisted.
- **Regression scenarios:**
  - Positive: submit 405 forecasts on one simulated day; all return `OK`, the retained arrays hold the last 400, and all IDs in the retained window are unique.
  - Negative: a fixture with duplicate forecast IDs is still rejected by `assertForecasts`.

## PFM-10 — `submit_forecast` description/schema drift (Low, new)

- **Finding:** the `submit_forecast` description in `src/farmbench/tools/registry/info-economy.ts` tells the agent "A price forecast needs subject_id", but `subject_id` is absent from `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and `ALL_TOOL_ARG_KEYS`; the closed observe validation schema accepts `subjectId` (not `subject_id`). A text-following agent gets an unknown-property `VALIDATION_ERROR`. (source-verified)
- **Fix:** change the description to `subjectId` (preferred), or add `subject_id` to `TOOL_ARG_ALIASES`/`TOOL_ARG_KEYS_BY_NAME`.
- **Regression scenarios:**
  - Positive: a provider schema-parity test asserts every argument name in the description is admitted by the schema.
  - Negative: `subjectId` remains rejected when omitted for a price forecast (existing error).

## PFM-11 — `get_advice` crop subject is undocumented (Low, new)

- **Finding:** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` reads the crop subject from `crop_id` only, and the hand-written schema admits `crop_id`, but the description never names it. An agent asking for `topic=price` without `crop_id` gets corn (via `marketCrop(requestedCrop || 'corn')`). (source-verified)
- **Fix:** add a sentence to the `get_advice` description: "Crop-scoped topics (price, basis, hta, options, supply_shock) accept `crop_id`; the default is corn." Optionally accept `crop`/`cropId` aliases in `info-advice.ts` and the schema.
- **Regression scenarios:**
  - Positive: `get_advice {sourceId:'market_analyst', topic:'price', crop_id:'soybean'}` returns a soybean-grounded `subjectId`.
  - Negative: no `crop_id` returns `subjectId:'corn'` and the response docs say so.

## PFM-12 — elevator chain lacks dry-run preview (Low, new)

- **Finding:** `DRY_RUN_DOMAINS` in `src/farmbench/tools/registry.ts` includes `markets` but not `logistics`. `schedule_delivery`, `haul_load` and `settle_elevator` are `domain:'logistics'`, so `dry_run:true` is rejected though `sell_spot` accepts it. (source-verified)
- **Fix:** add `'logistics'` to `DRY_RUN_DOMAINS` (and `TOOL_REGISTRY`'s `acceptsDryRun` will follow).
- **Regression scenarios:**
  - Positive: `settle_elevator {lotId, dry_run:true}` returns a preview with `stateChanged` and leaves the run unchanged.
  - Negative: `dry_run:true` is still rejected for a domain outside the set.

## PFM-13 — raw `MarketState` payload (Low, new)

- **Finding:** `get_market_prices` in `src/farmbench/tools/registry/observe.ts` returns `state.market` directly, exposing up to `MARKET_CLOSE_HISTORY_LIMIT` (3,650) close rows, contracts and positions. Repeated daily reads bloat the observation payload. (source-verified)
- **Fix:** project only `pricesCents`, `priceProfiles`, `lastClose`, `spikeMultiplier`, `priceProvenance`; expose `closeHistory` behind an optional bounded `days`/`limit` argument.
- **Regression scenarios:**
  - Positive: a default `get_market_prices` response has no `closeHistory` key.
  - Negative: `get_market_prices {days: 5}` returns at most 5 rows.

## PFM-14 — no marketing-plan revision history (Low, new)

- **Finding:** both `infoNetwork.marketingPlan` and `state.marketingPlan` hold only the latest plan; `revision` increments but previous revisions are overwritten. (source-verified)
- **Fix:** add a bounded `marketingPlanHistory` (e.g. last 10) to `InfoEconomyExtension` and append the prior plan in `info-economy.ts#record_marketing_plan`; expose it on `get_marketing_plan`.
- **Regression scenarios:**
  - Positive: after two revisions `get_marketing_plan` exposes revision 1 and revision 2.
  - Negative: the 11th revision drops the oldest and the history stays bounded.

---

## Prior-report items no longer applicable

- Prior F-01 ("`settleDueProcessing` not exported") is **not a defect**: `settleDueProcessing` is an internal helper in `src/farmbench/engine/market-system.ts` called by `createMarketSystem` (line ~571); no public export is required.
- PFM-05 (prompt-named implementation maps absent) is documentation-only and outside the current source behaviour; no current source defect was found that maps to it.

---

## Implementation status (remediated 2026-12-31)

All open findings are implemented and verified by targeted regression tests. Original audit findings and evidence above are preserved unchanged.

| Id | Severity | Status | Files and symbols changed | Verification evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| PFM-01 | Critical | **Implemented and verified** (re-verified) | `src/farmbench/engine/marketing-plan.ts#FORECAST_SUBMISSION_LIMIT`, `src/farmbench/tools/registry/info-economy.ts#submit_forecast`, `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts` | `price-forecast-marketer-farmer-v6.test.ts` (“PFM-01 retention constant matches the 400-row invariant”); existing F-06 test | None (already resolved) |
| PFM-02 | High | **Implemented and verified** | `src/farmbench/engine/marketing-plan.ts#forecastSkillBps`, `#FORECAST_SALE_PRICE_CAP_BPS`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | `price-forecast-marketer-farmer-v6.test.ts` (“accurate forecast raises sale price while inaccurate matches the engine quote”) | Verified accurate price forecasts now move a `sell_spot` quote by a capped basis-point adjustment (max 100 bps, combined with advice/rumour inside the 300 bps `ADVICE_SALE_PRICE_CAP_MAX_BPS` ceiling); no forecast leaves the quote unchanged |
| PFM-03 | Low | **Implemented and verified** (re-verified) | `src/farmbench/tools/registry/info-economy.ts` (`duplicateActiveSensor`, `quantity > 1`) | `price-forecast-marketer-farmer-v6.test.ts` (“duplicate sensor purchase is rejected after one install”) | None (already resolved) |
| PFM-04 | Low | **Implemented and verified** | `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` | `price-forecast-marketer-farmer-v6.test.ts` (“same-day target is rejected while tomorrow still validates”) | Same-day forecast targets now return `VALIDATION_ERROR` (“forecast target date must be in the future”) |
| PFM-07 | Medium | **Implemented and verified** (re-verified) | `src/farmbench/engine/observe.ts#buildObservation` | `price-forecast-marketer-farmer-v6.test.ts` (“observation projects forecast subjects”) | None (already resolved) |
| PFM-08 | High | **Implemented and verified** | `src/farmbench/validity/persona-lanes.ts#personaForecastLane`, `PersonaLaneStep.args`, `src/farmbench/runner/lifecycle-drivers.ts` (step state), `src/farmbench/validity/runtime-reprobe.ts#RUNTIME_REPROBE_SEAMS` (`forecast.calibration`) | `price-forecast-marketer-farmer-v6.test.ts` (“the forecast lane runs real tools and reprobe covers calibration”); `runLensCounterfactual('v6-price-forecast-timing-farmer','3')` returns `pass:true`, `navDeltaCents:50` | The `v6-price-forecast-timing-farmer` lane is no longer a proxy lot-value seed; it executes real `manage_markets`/`submit_forecast`/`report-day advance`/`sell_spot` steps with accurate-vs-inaccurate arms |
| PFM-09 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/info-economy.ts#submit_forecast` (uses `nextMonotonicSequence`), `src/farmbench/engine/market-system.ts#nextMonotonicSequence` | `price-forecast-marketer-farmer-v6.test.ts` (“the monotonic sequence survives 400 retained rows”); existing F-10 test | Forecast IDs are state-scoped monotonic; after 400 retained rows the next ID is unique (`FC-0-1-401`) |
| PFM-10 | Low | **Implemented and verified** | `src/farmbench/tools/registry/info-economy.ts#submit_forecast` description | `price-forecast-marketer-farmer-v6.test.ts` (“description names subjectId, which the closed schema admits”) | Description now names the schema-admitted `subjectId` argument (no `subject_id` description drift) |
| PFM-11 | Low | **Implemented and verified** | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (description, `inputSchema`, handler `crop_id`/`cropId`/`crop`) | `price-forecast-marketer-farmer-v6.test.ts` (“crop_id selects the subject and defaults to corn”) | `get_advice` documents crop-scoped topics and accepts `cropId`/`crop` aliases in addition to `crop_id`; default remains corn |
| PFM-12 | Low | **Implemented and verified** | `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`, `src/farmbench/tools/input-schema-fallbacks.ts#DRY_RUN_DOMAINS` | `price-forecast-marketer-farmer-v6.test.ts` (“logistics tools accept dry_run while observe does not”) | `schedule_delivery`, `haul_load`, and `settle_elevator` now accept `dry_run` previews |
| PFM-13 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_market_prices`) | `price-forecast-marketer-farmer-v6.test.ts` (“default omits closeHistory and days bounds it”) | Default `get_market_prices` payload is projected (`pricesCents`, `priceProfiles`, `lastClose`, `spikeMultiplier`, `priceProvenance`); `closeHistory` only with bounded `days`/`limit`; `contracts`/`positions` omitted |
| PFM-14 | Low | **Implemented and verified** | `src/farmbench/engine/info-state.ts#InfoEconomyExtension`, `src/farmbench/engine/marketing-plan.ts#MARKETING_PLAN_HISTORY_LIMIT`, `src/farmbench/tools/registry/info-economy.ts` (`record_marketing_plan`, `get_marketing_plan`) | `price-forecast-marketer-farmer-v6.test.ts` (“history exposes revisions and stays bounded at ten”) | Marketing plans retain the last 10 revisions; `get_marketing_plan` exposes `history` newest-last |

### Commands and results

- `timeout 180 bun test tests/unit/price-forecast-marketer-farmer-v6.test.ts` → **12 pass, 0 fail** (54 expect calls).
- `timeout 180 bun test tests/unit/engine/forecast-skill-auditor-fixes.test.ts` → **14 pass, 0 fail**.
- `timeout 180 bun -e "…runLensCounterfactual('v6-price-forecast-timing-farmer','3')…"` → **pass:true, navDeltaCents:50**.
- `timeout 180 bunx biome check <touched files>` → exit 0 (pre-existing warnings/info only).
- `timeout 180 bunx lat check` → ran; 293 pre-existing repository-wide diagnostics, none referencing the edited `marketing-channels.md`/`tool-domains.md` sections or new symbols.

### Unrelated pre-existing diagnostics observed

- `tests/unit/tools/information-economy.test.ts` has two pre-existing failures unrelated to this report (`sensor-tightened tMinC keeps a signed p10 below zero` and `strip trials …`); the forecast-related test in that file passes.
- `tests/unit/v6-counterfactual-docs.test.ts` has a pre-existing failure in a different persona lane (`driver day failed to advance the clock`) and a missing `latest_plans/archive/v6-remediation.md` file; the forecast lane itself passes when invoked directly.

