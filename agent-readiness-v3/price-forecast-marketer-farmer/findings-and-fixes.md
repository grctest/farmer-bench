# Findings and fixes — price-forecast marketer farmer

Severity-ranked, source-verified findings from the v3 re-analysis. All line numbers and symbols were checked against the current tree; no v1/v2 line numbers were trusted. There is no v1 or v2 folder for `price-forecast-marketer-farmer`, so there are no scenario-specific legacy findings to carry forward. The `FIXED` entries below are global post-v2 remediation items re-verified against current code and seed-1 probes for this persona.

## Ranked findings

### PFM-01 — High — NEW — The price-forecast path does not exist

The persona's defining action cannot be performed. `ForecastVariable` is only `tMaxC | tMinC | precipMm | rainProbability` (`src/farmbench/engine/info-state.ts:128-132`), `parseForecastVariable` mirrors that closed set (`src/farmbench/tools/registry/info-economy.ts:221-238`), `submit_forecast` rejects `variable:'price'` with `VALIDATION_ERROR` (probe B), `toForecastRecordState` always writes `topic:'weather'` (`src/farmbench/tools/registry/info-records.ts:137-161`) even though `ForecastRecordState.topic` admits `'price'` (`src/farmbench/engine/state/sensing-state.ts:88-101`), and `forecastCalibrationReport` resolves `actual` only from `dailyWeather` (`src/farmbench/engine/marketing-plan.ts:282-323`). The design claim in `lat.md/marketing-channels.md#Marketing plans` that `createForecastSubmission` captures price forecasts is not implemented.

Fix: add a price variable plus `cropId`/`subjectId` to `ForecastVariable` and `createForecastSubmission` (`info-state.ts:128-142`, `marketing-plan.ts:201-254`); accept it in `parseForecastVariable` and the tool description/schema (`info-economy.ts:221-238`, `input-schema-fallbacks.json`); set `topic:'price'` in `toForecastRecordState`; give `forecastCalibrationReport` a resolver that reads the realized market close for the target day from a bounded price-history seam instead of `dailyWeather`. Add a unit test that submits a corn price forecast and verifies MAE against the recorded close.

### PFM-02 — Medium — NEW — Forecast accuracy feeds nothing beyond a score

The only readers of `forecastCalibrationReport` are `submit_forecast`, `get_forecast_calibration` and `get_value_of_information` (`src/farmbench/tools/registry/info-economy.ts:1100`, `:1125`; `src/farmbench/tools/registry/info-value.ts:107`). `state.forecasts` is written by `submit_forecast` and otherwise only validated (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:75`). No sale price, alert, opportunity, lot choice, NAV or settlement consumes a score or its bias.

Fix: publish a bounded `forecastSkill` view from `buildObservation` (`src/farmbench/engine/observe.ts:1191-1198`) and let `visibleProfitOpportunities` name `submit_forecast` when skill is unmeasured (`src/farmbench/engine/profit-opportunities.ts`); optionally scale a timing advisory by recent bias. Add a counterfactual test asserting high- vs low-skill forecasts change realised sale price on the same seed.

### PFM-03 — Medium — NEW — `record_marketing_plan` provider schema omits `crops`/`targets`

The handler requires `input['crops'] ?? input['targets']` (`src/farmbench/tools/registry/info-economy.ts:167-175`), but the generated provider `inputSchema` for `record_marketing_plan` has neither key, while the alias `set_marketing_plan` has both (`src/farmbench/tools/input-schema-fallbacks.json`; confirmed via `exportToolSchemas()` in probe B). Dispatch still accepts crops because `validateToolArgs` uses the permissive `validationInputSchema` (`src/farmbench/runner/tool-validation.ts:39-46`; `src/farmbench/tools/registry.ts:384-403`), so this only blocks schema-constrained native callers — the exact callers a provider run uses.

Fix: add `crops` and `targets` to the `record_marketing_plan` entry in `input-schema-fallbacks.json` and add a schema-parity assertion between the primary tool and its alias.

### PFM-06 — Medium — NEW — Bias/conflict/knowledge-flag helpers are dead in the live advice path

`adviceBiasScore`, `adviceConflictDiscount` and `adviceQualityMultiplier` (`src/farmbench/engine/info-network.ts:320`, `:328`, `:339-347`) and `knowledgeFlagReduction`/`adjustedRiskRate` (`:485`, `:494-505`) have no tool or tick caller; they are only re-exported. `get_advice` computes fidelity from sensor × subscription alone (`src/farmbench/tools/registry/info-advice.ts:151-165`), so conflicts are reported but never discounted, and event-attendance knowledge flags never reduce a market decision risk. Price advice is corn-only because `topic === 'price'` resolves `marketCrop('corn')` (`:131-135`) and the schema exposes no crop argument.

Fix: multiply `fidelityMultiplier` by `adviceQualityMultiplier(source.id)`; add `crop`/`cropId` to the handler and fallback schema and pass `marketCrop(crop ?? 'corn')`; route `adjustedRiskRate` into the night risk path that holds `knowledgeFlags`; persist per-source rolling error from `adviceObservation` and use it to re-weight future reads.

### PFM-08 — High (design) — still-open — No profitability floor; timing cannot be separated from calibration

Probe E (no-op seed-1 dispatcher year) produced 1460 ticks, outcome `completed`, profit −5,407,987¢ and terminal cash 4,593,345¢. The committed reference (`docs/reference/scripted-year-baseline.json`) loses 5,634,594¢ / 5,100,325¢ / 4,928,778¢ on seeds 1–3. `scripts/check-reference-year.ts` intentionally does not enforce a floor (`lat.md/validity-evidence.md#Baselines`), and `lat.md/agent-readiness.md#V2 re-analysis` lists fixed-cost/yield calibration as requiring external data or a product decision.

Fix (external/product): calibrate fixed household/rent costs and realized yields against reference data, then add a profitability floor to `scripts/check-reference-year.ts` and re-baseline. No arbitrary constant should be introduced in this audit.

### PFM-04 — Low — NEW — Submit-response calibration uses the wrong seed

`submit_forecast` calls `forecastCalibrationReport(..., 'farmbench')` (`src/farmbench/tools/registry/info-economy.ts:1100-1104`) while `get_forecast_calibration` uses `context.seed` (`:1119-1129`). Probe C on seed 1: submit response `actual 10.2 / MAE 9.8`, dedicated read `actual 9.6 / MAE 10.4`; `dailyWeather('1',1).tMaxC = 9.6` vs `dailyWeather('farmbench',1).tMaxC = 10.2`.

Fix: change the handler signature to `(state, args, context)` and pass `context?.seed ?? 'farmbench'` to the preview call.

### PFM-05 — Low — NEW — Day-210 report is notice-only

`MARKET_REPORTS` day 210 targets cattle/hog (`src/farmbench/engine/market-rhythm.ts:26`), which are absent from the market price keys built by `createMarketState` (`src/farmbench/engine/markets.ts:116-182`, `:214-223`); the step loop skips undefined keys (`src/farmbench/engine/market-rhythm.ts:99-103`). Probe C confirmed the report applied and notified but moved no sale price.

Fix: add cattle/hog reference profiles so the report has a subject, or drop those crops from the due set and from `manage_markets calendar` when no market key exists.

### PFM-07 — Low — NEW — Observation lacks bid/price-path/forecast-variance views

`buildObservation` exposes only `marketReport.{enabled, appliedReports}` and low-severity 7-day report alerts (`src/farmbench/engine/observe.ts:937`, `:1191-1198`; `src/farmbench/engine/market-rhythm.ts:165-187`). The four-item opportunity cap (`:43`, `:1142-1149`) crowds out the `market_rhythm` opportunity (`src/farmbench/engine/profit-opportunities.ts:265-268`) on a fresh crop farm, so the enabling tool is not proactively named.

Fix: add bounded `latestBid`, `priceHistory` and `nextReports` to the `marketReport` block and give the market-rhythm opportunity priority or a dedicated always-visible marketing block.

### PFM-09 — Low — NEW — Shocks/competitors are not sale-price context

`supplyShockPriceMultiplier`/`rationedSupplyQuantity` are consumed only in input ordering (`src/farmbench/engine/input-market.ts:588`, `:605`); competitor arena publishes `npcLabourCrew`/`npcContractorCapacityPct` (`src/farmbench/engine/competitor-arena.ts:202-220`), not a price. The read tools `get_supply_shocks` and `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts:212`, `:1680`) therefore cannot inform a sale day.

Fix: apply an active shock factor in `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778-792`) or relabel the reads as input-cost/contractor context.

## Re-verified global fixes (post-v2 remediation)

These were repaired in earlier global passes and are confirmed working for this persona on seed 1; they are not re-opened here.

- **FIXED — PFM-10 market rhythm wiring.** Auto-seeded in `createSession` (`src/farmbench/runner/dispatcher.ts:366-377`), applied nightly (`src/farmbench/engine/finance-system.ts:121`), tools registered (`src/farmbench/tools/registry/market-rhythm.ts:20`), bands/bid/weight readable (probe A/C).
- **FIXED — PFM-11 sale integrity.** Caller price rejected, engine quote used, graded-lot settlement, drying/shrink/friction and delivery enforcement all real (`src/farmbench/tools/registry/markets.ts:162-316`, `:546-577`; `src/farmbench/engine/markets.ts:376-502`; probe D).
- **FIXED — PFM-12 plan records/revision.** Monotonic revisions and acreage coherence evaluation work (`src/farmbench/engine/marketing-plan.ts:67-101`, `:126-198`; probe B). Caveat: PFM-03 (schema) and the wrong outcome axis remain.
- **FIXED — PFM-13 information economy.** Paid advice/subscriptions/sensors charge cash, lower noise, and strip hidden truth (`src/farmbench/tools/registry/info-advice.ts:102-131`, `:184-233`; probe B/C). Caveat: PFM-06 (dead quality helpers, corn-only prices).
- **FIXED — PFM-14 delivery-window penalty.** Standing 70→64 with one deterministic notice and booking removal (`src/farmbench/engine/market-system.ts:537-594`; probe F).

## Validation performed

- `createRun({ seed:'1' })` → `createSession` → `invokeTool` for all tool calls; no live provider; no source edits.
- Disclosed injection of one synthetic graded corn lot for the execution probe only; full-year profit probe ran on a clean run.
- Full test suite not modified; this audit writes documentation only.
