# Price-forecast marketer farmer — agent readiness v6

## Overall verdict

**Partially functional.** Orientation, information, timing and execution stages are exposed and wired in current source. A delivered price advice signal can move a `sell_spot` quote inside a published ±100 bps band, and market-report nights move crop prices once per year. However, the persona's defining mechanic — submitted price forecasts and marketing-plan coherence — remains descriptive: `forecastCalibrationReport` and `evaluateMarketingPlan` are consumed only by read tools, never by sale decisions or settlement. Technical support is partial; economic viability for this persona is **not verifiable**.

- Technical support: Partial — forecast/plan records and scores are live but advisory-only; the information-to-timing path is live through advice signals.
- Economic result: Not verifiable — no runtime probe was run; the committed reference carries a generic `price-forecast-farmer` proxy lens that sets market prices directly rather than exercising forecast accuracy.

## Scope

One narrow strategy: a forecast-driven seller timing spot/forward sales around report days and cash bids over a 365-day season. Out of scope: derivatives, livestock, land, production depth, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, all non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current `src/farmbench/` source. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → Night → observation → ledger/scoring → invariants. Dated reports in this folder were used only to preserve finding IDs; every claim was re-derived from current source. **No tests, check chain, CLI run, dispatcher probe or live model provider was executed.** Runtime behavior is explicitly **not re-probed**.

Evaluation context recorded for any future evidence (not a probe): fixed seed example `--seed 1`, ruleset `standard` (and `realism_v1` noted separately), opening scenario from default run config, horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified** = read from current source; **committed-artifact** = dated reference file; **historical** = prior report; **runtime-probed** = none in this audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Information | Partially functional | [stage-2-information.md](stage-2-information.md) |
| 3 Forecasts | Partially functional | [stage-3-forecasts.md](stage-3-forecasts.md) |
| 4 Marketing plans | Partially functional | [stage-4-marketing-plans.md](stage-4-marketing-plans.md) |
| 5 Timing | Partially functional | [stage-5-timing.md](stage-5-timing.md) |
| 6 Execution | Partially functional | [stage-6-execution.md](stage-6-execution.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **PFM-08 (High, design):** no fixed-seed counterfactual lane exercises forecast accuracy or report-day timing. The committed `price-forecast-farmer` lens is a `marketLens` that sets `market.corn price` directly (530 vs 315 cents) and reads cash (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1069`), proving generic price timing, not this persona's accuracy edge.
- **PFM-02 (Medium):** `forecastCalibrationReport` and `evaluateMarketingPlan` have only read-tool consumers; MAE/RMSE/bias and plan coherence never gate a sale or settlement. The advice-signal path that *does* touch `sell_spot` is a separate seam capped at 100 bps.
- **PFM-04 (Low):** submit-preview calibration falls back to seed `'farmbench'` when `context.seed` is absent (`src/farmbench/tools/registry/info-economy.ts:1144-1146`); the dispatcher always supplies `session.run.seed`, so the defect is bounded to direct/legacy callers.
- **PFM-09 (Low):** `supplyShockReadContext` reports `context:'input-cost', salePriceEffect:'none'` even though it computes a `priceMultiplier` (`src/farmbench/engine/market-rhythm.ts:195-224`).

## Closed since the dated prior report (source-verified, not active findings)

- PFM-07: `buildObservation` now projects `marketReport.forecastSubjects`, `forecastCount`, `forecastSpreadPct` and `enablingTool` (`src/farmbench/engine/observe.ts:2541-2549`), not just `enabled`/`appliedReports`. Cash bid remains a dedicated `manage_markets action=bid` read.
- Price-subject support: `submit_forecast variable=price` validates a crop subject and replays recorded market closes via `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` and `#forecastCalibrationReport`.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
