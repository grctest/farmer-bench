# Price-forecast marketer farmer — agent-readiness audit (v6 re-run)

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Every tool in the narrow forecast/timing tech tree is registered exactly once, provider-visible, phase/state reachable, and routed to a live handler. Spot/forward/elevator/direct settlements, freight, dockage, delivery-window penalties, receivables, ledger and NAV all have live callers. No source-only defect prevents a correct agent from walking the public tool surface through a full season. **Runtime behavior was not re-probed** (the fixed-seed dispatcher probe is skipped per operator instruction), so this verdict is source evidence, not a claim of observed runtime success.
- **Economic viability: not demonstrated (source-derived upper bound is at best break-even).** Forecast calibration and marketing-plan grades are descriptive and feed neither settlement nor scoring; the only live price-information seam (`ADVICE_SALE_PRICE_CAP_BPS = 100`) saturates at +1% and the published analyst bias already saturates that cap, so forecast *accuracy* does not differentiate outcomes. A source-derived upper bound on the shipped opening (40 acres, corn ~500c/bu) is ≈ break-even against the required information bundle. No fixed-seed lane measures accurate-vs-inaccurate forecasts sold on a report day. [source-verified / source-verified (arithmetic)]

## Audit basis (recorded context)

| Item | Value | Evidence class |
|---|---|---|
| Seed | `1` is the example only; **no run was executed**. Static evidence is seed-independent except where a seeded draw is named (`markets.report`). | historical (prompt) / source-verified |
| Ruleset | `realism_v1` (default from `src/farmbench/engine/run-config.ts#resolveRunConfig`, line 233) | source-verified |
| Opening scenario | `buildStartingState` with shipped catalogs: 1 leased field of 40 acres, opening cash 10,000,000c, no grain lots, layer herd present but unused by this persona, market opened by `createMarketState(marketBasePrices, …)`. `src/farmbench/engine/scenario.ts#buildStartingState`, lines 540–799 | source-verified |
| Horizon | 365 crop days × 4 phases = 1,460 ticks. Attempt horizon is supplied via `SessionOptions.horizonEndAbsoluteDay`; a bare `createSession` is unbounded. `src/farmbench/runner/dispatcher.ts#createSession`, line 461 | source-verified |
| Runtime probe | **Skipped / not re-probed.** No `bun test`, no model provider, no dispatcher execution. | operator instruction |
| Prior reports | Treated as historical leads only; the target folder was empty before this run. PFM-01/PFM-07/PFM-08 come from the prompt's implementation notes. | historical |

## Evidence classes used

- **source-verified** — read directly from current source symbols on disk.
- **source-verified (arithmetic)** — arithmetic over published source constants; proves an upper bound/impossibility, not runtime success.
- **committed-artifact** — dated artifact (none relied upon for current status).
- **runtime-probed** — only from an executed dispatcher call (none in this audit).
- **historical** — prior-audit or prompt-supplied lead, not current proof.

`lat.md/*.md` files were read as *intent/design docs*, not as proof of runtime behavior.

## Stage documents

| Stage | File | Stage result |
|---|---|---|
| 1 — Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 — Information | [stage-2-information.md](stage-2-information.md) | Fully functional |
| 3 — Forecasts | [stage-3-forecasts.md](stage-3-forecasts.md) | Partially functional |
| 4 — Marketing plans | [stage-4-marketing-plans.md](stage-4-marketing-plans.md) | Partially functional |
| 5 — Timing | [stage-5-timing.md](stage-5-timing.md) | Partially functional |
| 6 — Execution | [stage-6-execution.md](stage-6-execution.md) | Fully functional |
| 7 — Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable / source-derived at best break-even |

Also: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Findings by severity (open)

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 5 | PFM-08, PFM-09, PFM-10, PFM-11, PFM-12 |
| Medium | 2 | PFM-13, PFM-14 |
| Low | 3 | PFM-15, PFM-16, PFM-17 |

### Top findings

1. **PFM-08 (High)** — the only persona lane named `v6-price-forecast-timing-farmer` is a `proxy: true` lane that injects a fabricated lot with caller-chosen `valueCents` and calls only `end_phase`; no lane submits forecasts, scores accuracy, or sells on a report day. [source-verified]
2. **PFM-09 (High)** — at the 400-row retention cap, `submit_forecast` derives its id from the capped array length, so a second same-day submission reuses the prior id; the duplicate fails `assertForecasts` and is rejected as a generic `INVARIANT_VIOLATION`, permanently wedging the tool. [source-verified]
3. **PFM-12 (High)** — forecast accuracy is decoupled from the sale: market-analyst bias (+10%) already saturates the 100 bps advice cap, and the information bundle is at best break-even on the shipped opening. [source-verified (arithmetic)]

## Resolved since prior audit

- **PFM-01 (was Critical)** — retention and invariant now share one constant: `FORECAST_SUBMISSION_LIMIT = 400` in `src/farmbench/engine/marketing-plan.ts#41`, and `assertForecasts` imports that same constant (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts#317`). The handler slices both `info.forecastSubmissions` and `state.forecasts` with `.slice(-FORECAST_SUBMISSION_LIMIT)` (`info-economy.ts#1312,1335`). The 500-vs-400 mismatch no longer exists. A *new* residual at the cap is tracked as PFM-09. [source-verified]
- **PFM-07 (was High/Open)** — `buildObservation` projects `forecastSubjects`/`forecastCount`/`forecastSpreadPct` (`engine/observe.ts#225,690,2986–2988,4264–4272`); price-subject validation is live in `submit_forecast` (`info-economy.ts#1222–1233` via `isPriceForecastSubject`); `set_marketing_plan` spreads the `record_marketing_plan` tool definition so alias parity holds (`info-value.ts#67–76`); caller-price marks are rejected by `sell_spot` (`markets-tool-sell-spot.ts#249–261`). [source-verified]

## Scope

Only agentic farming operations/system functionality for the forecast-and-timing strategy were audited. Farmer home life, succession, contract mechanics, hedging margin, production depth and land deals were excluded except where a timing decision touches them.
