# Findings and fixes — price-forecast marketer farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### PFM-08 — High — No fixed-seed lane submits accurate vs inaccurate price forecasts, enables rhythm and sells on a report day

**Finding (source-verified).** No fixed-seed lane submits accurate vs inaccurate price forecasts, enables rhythm and sells on a report day. The committed lens writes the price field (`lifecycle-drivers-environmental.ts:1072`, V6 set `:1592`); the new `v6-price-forecast-timing-farmer` lane is `proxy:true` and sets lot `valueCents` directly with only an `end_phase` step (`persona-lanes.ts:85-90,118-148`). Applies to stage(s) 7.

**Fix.** Add a persona lane that submits accurate and inaccurate `variable=price` forecasts, enables `manage_markets action=enable`, sells on a report day and reads NAV with `proxy:false`; do not reuse the price-setting `marketLens` or the direct-value proxy lane.

**Positive regression scenario (proposed).** Accurate-forecast arm has higher terminal NAV than the inaccurate arm on a published-profitable seed.

**Negative regression scenario (proposed).** Both arms settle identically because calibration is advisory-only (current behavior).

### PFM-02 — Medium — Calibration MAE/RMSE/bias and plan coherence are produced but have only read-tool consumers (`marketing-plan

**Finding (source-verified).** Calibration MAE/RMSE/bias and plan coherence are produced but have only read-tool consumers (`marketing-plan.ts#forecastCalibrationReport:402`, `#evaluateMarketingPlan:228`; consumers `info-value.ts:115-116`, `info-economy.ts:162,1000,1022,1159,1208`); `scoreFarmRun:968` reads no calibration field. Applies to stage(s) 3, 4, 7.

**Fix.** Add a state-derived `forecastSkillPct` consumed by a bounded spot-timing seam alongside `adviceSalePriceMultiplier` (`market-advice.ts:438`), and add realized-price variance to plan evaluation.

**Positive regression scenario (proposed).** A provably accurate forecast changes the timed sale price and NAV.

**Negative regression scenario (proposed).** A worse MAE leaves plan grade, sale price and NAV unchanged (current behavior).

### PFM-04 — Low — Preview calibration uses seed `'farmbench'` when `context

**Finding (source-verified).** Preview calibration uses seed `'farmbench'` when `context.seed` is absent (`info-economy.ts:622,884,923,1158,1204`); the dispatcher always supplies the run seed (`:1495`), so exposure is limited to direct/legacy callers. Applies to stage(s) 3.

**Fix.** Thread the run seed through every preview context and reject a preview when no seed is available.

**Positive regression scenario (proposed).** A preview and live submission on the same seed report identical calibration.

**Negative regression scenario (proposed).** A default-seed preview diverges from the live market close path.

### PFM-09 — Low — `supplyShockReadContext` computes a `priceMultiplier` but reports `context:'input-cost'`, `salePriceEffect:'none'` (`market-rhythm

**Finding (source-verified).** `supplyShockReadContext` computes a `priceMultiplier` but reports `context:'input-cost'`, `salePriceEffect:'none'` (`market-rhythm.ts:195-224`), so shocks cannot inform sale-price expectations despite `supplyShockPriceMultiplier` (`supply-shocks.ts:109`). Applies to stage(s) 5.

**Fix.** Add a sale-price multiplier to the graded-lot quote path for shippable products and expose it in the market-report observation view.

**Positive regression scenario (proposed).** A supply shock moves the graded-lot spot quote and is disclosed before sale.

**Negative regression scenario (proposed).** The readout still reports `salePriceEffect:'none'`.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **PFM-07 — forecast observation fields (stale line cites) — resolved (source-verified).** Closed by: engine/observe.ts#buildObservation projects forecastSubjects/forecastCount/forecastSpreadPct.
- **PFM-01/03/05/06 — price-subject validation, alias parity, caller-price rejection — resolved (source-verified).** Closed by: engine/observe.ts, tools/registry/info-advice.ts, tools/registry/info-economy.ts (re-verified live at current source).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Changed files: `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/info-advice.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
