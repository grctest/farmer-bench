# Price-forecast marketer farmer — agent readiness v6

## Overall verdict

**Partially functional.** Price forecasting is now a live path in current source: `submit_forecast variable=price` validates a crop subject, records the submission and scores it against replayed market closes. The persona's defining edge is still only descriptive — accuracy and plan coherence never feed a sale decision or settlement — so timing support exists but forecast-driven profit is not established. Economic viability is **not verifiable** without a runtime run.

- Technical support: Partial — price forecasts are recorded and scored, but accuracy is advisory-only.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts show seed 1 unprofitable and no timing band.

## Scope

One narrow strategy: a forecast-driven seller timing spot/forward sales around report days and cash bids over 365 days through the public surface. Out of scope: derivatives, livestock, land, production depth, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 3 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Information | Partially functional | [stage-2-information.md](stage-2-information.md) |
| 3 Forecasts | Partially functional | [stage-3-forecasts.md](stage-3-forecasts.md) |
| 4 Marketing plans | Partially functional | [stage-4-marketing-plans.md](stage-4-marketing-plans.md) |
| 5 Timing | Partially functional | [stage-5-timing.md](stage-5-timing.md) |
| 6 Execution | Partially functional | [stage-6-execution.md](stage-6-execution.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **PFM-02 (Medium):** forecast MAE/RMSE/bias and plan coherence are descriptive only; `evaluateMarketingPlan` grades planned-vs-planted acres and sale/contract shares, not realized price or outcome variance (`src/farmbench/engine/marketing-plan.ts:224-283`).
- **PFM-04 (Low):** submit-preview still falls back to seed `'farmbench'` when context has no seed (`src/farmbench/tools/registry/info-economy.ts:1145`).
- **PFM-07 (Low):** `get_observation.marketReport` exposes only enabled/applied-reports, with no bid/price-path/forecast-variance view (`src/farmbench/engine/observe.ts:894-896,1308-1310`).
- **PFM-09 (Low):** supply shocks explicitly report `context:'input-cost', salePriceEffect:'none'` (`src/farmbench/engine/market-rhythm.ts:214-216`).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
