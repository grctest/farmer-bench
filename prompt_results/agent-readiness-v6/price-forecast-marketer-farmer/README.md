# price-forecast marketer farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Orientation, market reads, advice signals, forecast/plan records, report-day timing and all sale outlets are exposed and wired. The defining edge is not: forecast calibration and plan coherence are consumed only by read tools, never by a sale decision or settlement. A separate price-advice signal can move `sell_spot` within a 100 bps cap but that is not forecast accuracy.

Economic viability: Not verifiable from source alone. No fixed-seed run was executed; the committed `price-forecast-farmer` lens sets `market.corn price` 530 vs 315 cents and reads cash, so it prices generic timing rather than this persona's accuracy edge. Neither seed 1 nor the generic reference establishes profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

A forecast-driven seller timing spot/forward sales around report days and cash bids. Out of scope: derivatives, livestock, land and production depth (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Information | Fully functional by source | [stage-2-information.md](stage-2-information.md) |
| 3 | Forecasts | Partially functional | [stage-3-forecasts.md](stage-3-forecasts.md) |
| 4 | Marketing plans | Partially functional | [stage-4-marketing-plans.md](stage-4-marketing-plans.md) |
| 5 | Timing | Partially functional | [stage-5-timing.md](stage-5-timing.md) |
| 6 | Execution | Fully functional by source | [stage-6-execution.md](stage-6-execution.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **PFM-08 (High, design):** no fixed-seed lane exercises forecast accuracy or report-day timing; the committed `price-forecast-farmer` lens is a `marketLens` that writes `market.corn price` directly (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1069`), and `V6_PERSONA_LENSES` (:1589) has no price-forecast entry.
2. **PFM-02 (Medium):** `forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts:398`) and `evaluateMarketingPlan` (:224) have only read-tool consumers (`tools/registry/info-value.ts:109`; `tools/registry/info-economy.ts:161,987,1009,1146,1195`); no sale or settlement reads MAE/RMSE/bias or plan coherence.
3. **PFM-04 (Low):** preview calibration falls back to seed `'farmbench'` when `context.seed` is absent (`src/farmbench/tools/registry/info-economy.ts:609,871,910,1145,1191`); `invokeTool` always supplies `session.run.seed`, so the drift is bounded to direct/legacy callers.
4. **PFM-09 (Low):** `supplyShockReadContext` (`src/farmbench/engine/market-rhythm.ts:195-224`) computes `priceMultiplier` but returns `context:'input-cost', salePriceEffect:'none'`.

## Now-fixed / re-verified items

- **PFM-07 — FIXED (re-verified, source-verified).** `buildObservation` projects `forecastSubjects`, `forecastCount`, `forecastSpreadPct` and `enablingTool` (`src/farmbench/engine/observe.ts:153,583,2653`); market-report state is observable before sale.
- **Price-subject validation — FIXED (re-verified, source-verified).** `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:299`) validates subject/date/value and replays market closes in `forecastCalibrationReport` (:398).
- **Plan alias parity — FIXED (re-verified, source-verified).** `record_marketing_plan` (`tools/registry/info-economy.ts`) and `set_marketing_plan` (`tools/registry/info-value.ts`) both resolve to `createMarketingPlanRecord`/`evaluateMarketingPlan`; duplicate names are rejected at `TOOL_REGISTRY`.
- **Caller-controlled sale price — FIXED (re-verified, source-verified).** All market outlets settle through `market-sale-paths.ts#settledLotPriceCents:205`; a caller price cannot lift realization.
- **Historical caveat:** the prior blanket claim 'information never moves a sale' is false in current source — `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68` is consumed in the `sell_spot` path, but it is a different seam from forecast accuracy.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
