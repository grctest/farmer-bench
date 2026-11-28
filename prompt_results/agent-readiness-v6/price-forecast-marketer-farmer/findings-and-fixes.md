# Findings and fixes — price-forecast marketer farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| PFM-08 | High (design) | 7 | No fixed-seed lane submits accurate vs inaccurate price forecasts, enables rhythm and sells on a report day; the committed `price-forecast-farmer` lens writes the price field itself (committed-artifact + source-verified). | src/farmbench/runner/lifecycle-drivers-environmental.ts:1069 `marketLens('price-forecast-farmer',...)`; `:1589 V6_PERSONA_LENSES`; `docs/reference/scripted-year-baseline.json` lens id only | committed-artifact + source-verified | Add a persona lane that submits an accurate and an inaccurate `variable=price` forecast, enables `manage_markets action=enable`, sells on a report day and reads NAV with `proxy:false`; do not reuse the price-setting `marketLens`. | Accurate-forecast arm has higher terminal NAV than the inaccurate arm on a published-profitable seed. | Both arms settle identically because calibration is advisory-only (current behavior). |
| PFM-02 | Medium | 3,4,7 | Calibration MAE/RMSE/bias and plan coherence are produced but have only read-tool consumers; no sale decision or settlement reads them (source-verified). | src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport:398, #evaluateMarketingPlan:224; consumers tools/registry/info-value.ts:109 and tools/registry/info-economy.ts:161,987,1009,1146,1195 | source-verified | Add a state-derived `forecastSkillPct` consumed by a bounded spot-timing seam alongside `adviceSalePriceMultiplier`, and add realized-price variance to plan evaluation. | A provably accurate forecast changes the timed sale price and NAV. | A worse MAE leaves plan grade, sale price and NAV unchanged (current behavior). |
| PFM-04 | Low | 3 | Preview calibration uses seed `'farmbench'` when `context.seed` is absent; dispatcher always supplies the run seed, so exposure is limited to direct/legacy callers (source-verified). | src/farmbench/tools/registry/info-economy.ts:609,871,910,1145,1191; caller src/farmbench/runner/dispatcher.ts:1422 | source-verified | Thread the run seed through every preview context and reject a preview when no seed is available. | A preview and a live submission on the same seed report identical calibration. | A default-seed preview diverges from the live market close path. |
| PFM-09 | Low | 5 | `supplyShockReadContext` computes a `priceMultiplier` but reports `context:'input-cost', salePriceEffect:'none'`, so shocks cannot inform sale-price expectations (source-verified). | src/farmbench/engine/market-rhythm.ts#supplyShockReadContext:195-224; multiplier src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier | source-verified | Add a sale-price multiplier to the graded-lot quote path for shippable products and expose it in the market-report observation view. | A supply shock moves the graded-lot spot quote and is disclosed before sale. | The readout still reports `salePriceEffect:'none'`. |

## Re-statused prior findings

- PFM-08 — STILL OPEN (source-verified + committed-artifact). `lifecycle-drivers-environmental.ts:1069` and `:1589` re-read; no persona lane added by the 2026-11-28 commits.
- PFM-02 — STILL OPEN (source-verified). Consumer list re-confirmed by direct symbol search; `scoreFarmRun` (`engine/scoring.ts:968`) reads no calibration field.
- PFM-04 — STILL OPEN (source-verified). Five `'farmbench'` seed fallbacks remain; dispatcher always supplies the run seed, so impact is bounded.
- PFM-09 — STILL OPEN (source-verified). `salePriceEffect:'none'` retained in `supplyShockReadContext`.
- PFM-01/03/05/06/07 — CLOSED (re-verified current). Subject validation, alias parity, once-per-year report steps and advice quality helpers are live; none is an active finding.

## Now-fixed / re-verified items

- **PFM-07 — FIXED (re-verified, source-verified).** `buildObservation` projects `forecastSubjects`, `forecastCount`, `forecastSpreadPct` and `enablingTool` (`src/farmbench/engine/observe.ts:153,583,2653`); market-report state is observable before sale.
- **Price-subject validation — FIXED (re-verified, source-verified).** `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:299`) validates subject/date/value and replays market closes in `forecastCalibrationReport` (:398).
- **Plan alias parity — FIXED (re-verified, source-verified).** `record_marketing_plan` (`tools/registry/info-economy.ts`) and `set_marketing_plan` (`tools/registry/info-value.ts`) both resolve to `createMarketingPlanRecord`/`evaluateMarketingPlan`; duplicate names are rejected at `TOOL_REGISTRY`.
- **Caller-controlled sale price — FIXED (re-verified, source-verified).** All market outlets settle through `market-sale-paths.ts#settledLotPriceCents:205`; a caller price cannot lift realization.
- **Historical caveat:** the prior blanket claim 'information never moves a sale' is false in current source — `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68` is consumed in the `sell_spot` path, but it is a different seam from forecast accuracy.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |
