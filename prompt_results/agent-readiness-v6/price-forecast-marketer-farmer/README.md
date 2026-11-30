# Price-forecast marketer farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads at HEAD `b170effb` (prior snapshot `b22a8a34`). `marketing-plan.ts` (+50), `info-economy.ts` (+15), `info-value.ts` (+46), `info-network.ts` (+56), `markets.ts` (+52) and the new `validity/persona-lanes.ts` were re-opened. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): market reads/rhythm, information purchase, forecast submission/calibration, marketing plans, report-day steps and sale settlement are wired through the public surface. Four findings persist: no fixed-seed lane submits accurate versus inaccurate price forecasts (PFM-08); calibration MAE/RMSE/bias and plan coherence have only read-tool consumers (PFM-02); five `'farmbench'` seed fallbacks remain in preview contexts (PFM-04); and `supplyShockReadContext` reports `salePriceEffect:'none'` (PFM-09). A new `v6-price-forecast-timing-farmer` proxy lane prices lot value directly rather than executing forecast tools, which reinforces PFM-02 rather than closing it.

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy
- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim.

## Scope
Forecast-driven seller: buy information, submit forecasts, score accuracy, follow a marketing plan, time spot/forward sales around reports and bids. Derivatives, livestock, land and contract mechanics out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 (PFM-08) |
| Medium | 1 (PFM-02) |
| Low | 2 (PFM-04, PFM-09) |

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
1. **PFM-08 (High, design/economic)** — no fixed-seed lane submits accurate vs inaccurate `variable=price` forecasts and sells on a report day; the committed `price-forecast-farmer` lens writes the price field itself (`lifecycle-drivers-environmental.ts:1072`, `:1592`); the new proxy lane (`:1746` → `persona-lanes.ts:85-90`) sets lot value directly with `proxy:true`.
2. **PFM-02 (Medium)** — calibration/plan scores have only read consumers (`marketing-plan.ts:402`, `marketing-plan.ts:228`); `scoreFarmRun:968` reads no calibration field.
3. **PFM-04 (Low)** — five `'farmbench'` seed fallbacks at `info-economy.ts:622,884,923,1158,1204` (dispatcher passes run seed at `:1495`).

## Now-fixed / resolved items
- **PFM-07 — FIXED (line numbers drifted).** `buildObservation` now projects `forecastSubjects`, `forecastCount`, `forecastSpreadPct` at `observe.ts:168,598,3006` (prior cited `:153,583,2653`).
- **Price-subject validation — FIXED.** `createForecastSubmission:303` validates subject/date/value; replay in `forecastCalibrationReport:402`.
- **Plan alias parity — FIXED.** `record_marketing_plan` (`info-economy.ts:948`) and `set_marketing_plan` (`info-value.ts:66`) both resolve to `createMarketingPlanRecord:169`/`evaluateMarketingPlan:228`.
- **Caller-controlled sale price — FIXED.** All outlets settle through `market-sale-paths.ts#settledLotPriceCents:205`.
- **Historical caveat corrected:** `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68` is consumed by `markets-tool-sell-spot.ts:570`; information can move a sale price, but through advice, not forecast accuracy.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 1, Medium 1, Low 2 open finding(s). Resolved: PFM-07 — forecast observation fields (stale line cites); PFM-01/03/05/06 — price-subject validation, alias parity, caller-price rejection. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
