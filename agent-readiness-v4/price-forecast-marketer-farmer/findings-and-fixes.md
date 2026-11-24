# Findings and fixes — price-forecast marketer farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (PFM-01..PFM-14) was re-opened against current source; no v3 line number was trusted. One seed-1 probe (`/tmp/opencode/probe-v4-pfm.ts`) confirmed the `price` rejection, schema gap and cattle/hog keys; night report-step and full-year NAV claims are **source/artifact-verified, runtime not re-probed**. No probe result is invented.

Severity: **High** blocks or misleads a timing strategy; **Medium** dead/undiscoverable seam; **Low** detail drift; **Info** clean check. Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## PFM-01 — High — still-open — no price-forecast path

**Current evidence.** `src/farmbench/engine/info-state.ts#ForecastVariable:128-132` is still `tMaxC | tMinC | precipMm | rainProbability`; `src/farmbench/tools/registry/info-economy.ts#parseForecastVariable:223-239` mirrors that closed set; probe `submit_forecast {variable:'price'}` returned `VALIDATION_ERROR {field:'variable', reason:'variable must be tMaxC, tMinC, precipMm or rainProbability'}`. `src/farmbench/tools/registry/info-records.ts:158` still writes `topic:'weather'`, and `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport:282-294` resolves `actual` only from `dailyWeather(seed, submission.targetDay)`. The `lat.md/marketing-channels.md#Marketing plans` claim that price forecasts are captured remains unimplemented.

**Exact fix.** Add a `price` variable plus `cropId`/`subjectId` to `ForecastVariable` (`info-state.ts:128-145`) and `createForecastSubmission` (`marketing-plan.ts:201-254`); accept it in `parseForecastVariable` and the tool description/schema; set `topic:'price'` in `toForecastRecordState`; give `forecastCalibrationReport` a resolver that reads the realized market close for the target day from a bounded price-history seam. Add a unit test submitting a corn price forecast and verifying MAE against the recorded close.

## PFM-02 — Medium — still-open — accuracy feeds nothing beyond a score

**Current evidence.** Readers of `forecastCalibrationReport` remain only `submit_forecast` (`info-economy.ts:1131`), `get_forecast_calibration` (`:1162`) and `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:109`). No `forecastSkill` view is published by `buildObservation` (grep: only unrelated `forecastSkillPct` difficulty config in `run-config.ts:291`, `difficulty.ts:48`), and `src/farmbench/engine/profit-opportunities.ts:284,459,622` lists a `market_rhythm` opportunity but no forecast-skill lever. No sale price, alert, lot choice, NAV or settlement consumes a score or bias.

**Exact fix.** Publish a bounded `forecastSkill` view from `buildObservation` and name `submit_forecast` when skill is unmeasured; optionally scale a timing advisory by recent bias. Add a counterfactual test asserting high- vs low-skill forecasts change realised sale price on the same seed.

## PFM-03 — Medium — still-open — plan schema omits load-bearing keys

**Current evidence.** `src/farmbench/tools/registry/info-economy.ts:173-175` reads `input['crops'] ?? input['targets']`, but the generated provider schema for `record_marketing_plan` has neither key (probe: `crops:false, targets:false`), while the alias `set_marketing_plan` has both (`probe: true/true`). `src/farmbench/tools/input-schema-fallbacks.ts` does not list `crops`/`targets` in `COMMON_TOOL_ARG_KEYS`, and the tool-specific entry in `input-schema-fallbacks.json` lacks them. Dispatch remains permissive, so only schema-constrained native/provider callers are blocked.

**Exact fix.** Add `crops` and `targets` to the `record_marketing_plan` entry in `input-schema-fallbacks.json` (or `V3_HANDLER_ARG_KEYS`) and add a schema-parity assertion between the primary tool and its alias.

## PFM-04 — Low — still-open — submit-preview uses the wrong seed

**Current evidence.** `src/farmbench/tools/registry/info-economy.ts:1131-1141` calls `forecastCalibrationReport(..., 'farmbench')` and `forecastIntervalCoverage(..., 'farmbench')` on the submit response, while `get_forecast_calibration` derives `seed` from `context.seed` (`:1156-1166`). This contradicts the design's deterministic seed handling; source-verified, runtime MAE comparison not re-probed in v4.

**Exact fix.** Give the submit handler `(state, args, context)` and pass `context?.seed ?? 'farmbench'` to both calls.

## PFM-05 — Low — FIXED — day-210 report now moves a price

**Current evidence.** `src/farmbench/engine/markets.ts:248-259` adds `cattle` and `hog` price profiles to `DEFAULT_PRICE_PROFILES` with an explicit comment that the day-210 step previously drew but moved no price; `createMarketState` seeds `pricesCents` from those profiles (`:280-304`). Probe: `Object.keys(createMarketState().pricesCents)` includes both `cattle` and `hog`. **Fix:** none; keep a regression that the day-210 `livestock_on_feed` report changes at least one price key.

## PFM-06 — Medium — mostly FIXED — quality helpers now reach `get_advice`

**Fixed:** `src/farmbench/tools/registry/info-advice.ts:173-185` now multiplies fidelity by `adviceQualityMultiplier(source.id)` (which folds in `adviceBiasScore`/`adviceConflictDiscount`, `src/farmbench/engine/info-network.ts:331-353`) and `adjustedRiskRate(1, info.knowledgeFlags)` (`:505-513`), with a comment naming all four signals. **Open:** price truth is still `marketPrice(market, marketCrop('corn'))` (`info-advice.ts:142-146`); the provider schema now has a `crop` key (probe) but the handler never reads it (grep: no `crop` arg use), so a conforming caller's crop choice is silently ignored.

**Exact fix.** Read `stringArgAny(input,'crop')` and pass `marketCrop(crop ?? 'corn')` to `marketPrice`; add a regression that `get_advice topic:'price' crop:'wheat'` quotes wheat.

## PFM-07 — Low — still-open — no bid/price-path/forecast-variance view

**Current evidence.** `buildObservation` exposes only `marketReport: { enabled: true, appliedReports: marketRhythm.appliedReports.length }` (`src/farmbench/engine/observe.ts:1238-1245`) plus low-severity report alerts from `src/farmbench/engine/market-rhythm.ts:165-187`. No `latestBid`, `priceHistory`, `nextReports` or forecast-variance field exists. `visibleProfitOpportunities` lists a `market_rhythm` opportunity (`src/farmbench/engine/profit-opportunities.ts:284,459,622`) but the four-item opportunity cap can crowd it out on a fresh crop farm.

**Exact fix.** Add bounded `latestBid`, `priceHistory` and `nextReports` to the `marketReport` block and give the marketing opportunity priority or a dedicated always-visible block.

## PFM-09 — Low — still-open — shocks/competitors are not sale-price context

**Current evidence.** `supplyShockPriceMultiplier`/`rationedSupplyQuantity` are consumed only in input ordering (`src/farmbench/engine/input-market.ts:593,610`). `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:885` does not apply an active shock factor; `competitor-arena.ts:203-220` publishes `npcLabourCrew`/`npcContractorCapacityPct`, not a price. The read tools therefore cannot inform a sale day.

**Exact fix.** Apply an active shock factor in `counterpartySalePriceCents` or relabel `get_supply_shocks`/`get_competitors` as input-cost/contractor context.

## PFM-08 — High (design) — PARTIAL — published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with `profitable` flags false/true/true. `scripts/check-reference-year.ts:13` still defines `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag; `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no persona-specific band exists. **Fix:** none local; keep the bidirectional flag check.

## PFM-10..PFM-14 — Info — FIXED — preserved global fixes

- **PFM-10 rhythm:** auto-seeded in `createSession` (`src/farmbench/runner/dispatcher.ts:366-373`), applied nightly (`src/farmbench/engine/finance-system.ts:121`), tools registered (`src/farmbench/tools/registry/market-rhythm.ts:20`).
- **PFM-11 sale integrity:** engine pricing, caller-price rejection, graded-lot/drying/shrink/friction and delivery enforcement (`src/farmbench/tools/registry/markets.ts:162-316,546-577`; `src/farmbench/engine/markets.ts:376-502`).
- **PFM-12 plans:** record/revise/evaluate (`src/farmbench/engine/marketing-plan.ts:67-101,126-198`); caveat PFM-03.
- **PFM-13 info economy:** paid advice/subscriptions/sensors charge cash and lower noise (`src/farmbench/tools/registry/info-advice.ts:102-131,184-233`); caveat PFM-06.
- **PFM-14 delivery penalty:** standing penalty with deterministic notice (`src/farmbench/engine/market-system.ts:537-594`).

## v3 findings now closed by applied fixes

- **PFM-05** — cattle/hog price profiles added (`src/farmbench/engine/markets.ts:248-259`; probe keys present).
- **PFM-06 (headline)** — `adviceQualityMultiplier` and `adjustedRiskRate` folded into `get_advice` fidelity (`info-advice.ts:173-185`); residual corn-only price arg remains.

- PFM-10..14 were already FIXED in v3 and remain so.

Not closed: PFM-01, PFM-02, PFM-03, PFM-04, PFM-07, PFM-09; PFM-08 PARTIAL — published flags now verified bidirectionally but seed 1 remains unprofitable and no timing-specific band exists.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set against current source. **No additional still-open finding was demonstrably closed:** `ForecastVariable` remains weather-only (`info-state.ts:128-132`) and `submit_forecast` still rejects `price` (`info-economy.ts:1033`); no `forecastSkill` consumer exists; the submit-preview still uses hardcoded `'farmbench'` (`info-economy.ts:1131-1141`); `marketReport` exposes only `enabled`/`appliedReports` (`observe.ts:1241-1245`); shocks remain input-cost-only (`input-market.ts:593,610`). The landed information changes (`errorBand`, sensor residual, p10/p90, interval tightening, sanitized advice) are weather-forecast/advice-side, not price-forecast-side. New caveat: PFM-08 is PARTIAL — published flags verified bidirectionally, but seed 1 is unprofitable and no timing-specific band exists.

## Recommended fix order

1. PFM-01 (+ PFM-02) — add the price-forecast variable/topic/calibration seam and wire skill into a visible advisory; this creates the persona's edge.
2. PFM-03 (schema parity) and PFM-04 (seed) — cheap correctness wins for provider callers.
3. PFM-07 (observation), PFM-06 residual (crop arg), PFM-09 (shock context); preserve PFM-05/08/10..14 with regressions.
