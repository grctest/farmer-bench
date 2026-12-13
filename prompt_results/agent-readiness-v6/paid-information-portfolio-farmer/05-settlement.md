# Stage 5 - Settlement

Information costs and any resulting marketing decision must post once and reconcile with NAV; a read-only value-of-information readout that never changes a decision is a finding.

## Trace

- **Exposed.** `get_finance_status`, `get_nav_breakdown`, `get_info_status`, `get_trial_results`, sale tools.
- **Reachable.** Costs are posted at purchase/trial start; resulting marketing is a normal sale with its usual gates.
- **Executed.** Sensor, subscription and trial expenses post once through `payCash`/ledger. Info assets are persisted across ticks and the year boundary; subscriptions expire by date and trials settle by year. Marketing sells through the standard lot path.
- **Effective.** Advice fidelity changes the advice the agent reads; the marketing decision remains the agent's. No handler maps fidelity to a sale price or timing automatically.
- **Observable.** Costs, expiry, coverage, lag, trial intervals and the enabling tool for a stale feed are disclosed.
- **Settled.** Expenses reduce cash once; NAV does not double count them (they are consumed expenses, not assets). Sensor residual value, if any, follows `sensorResidualCents` in the NAV sensor bucket; the strip-trial and subscription records carry no NAV value.
- **Repeatable.** A second season must re-purchase expiring assets; a completed trial cannot be re-settled because settlement is keyed on settled year results.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Purchase cost | buy/subscribe/trial | handlers | - | expense/cash | [[src/farmbench/tools/registry/info-economy.ts]] | source-verified |
| Durability | - | active-date filters | - | - | [[src/farmbench/engine/info-subscriptions.ts]] | source-verified |
| Trial settle once | Night | `settleStripTrialsNight` | settled results | - | [[src/farmbench/engine/strip-trials.ts#settleStripTrialsNight]] | source-verified |
| NAV | `get_nav_breakdown` | `computeNav` | - | sensor residual | [[src/farmbench/engine/scoring.ts#computeNav]] | source-verified |
| Marketing | sale tools | sale handlers | inventory | cash | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] | source-verified |

## Findings in this stage

- **INF-01 (Medium, repeated):** fidelity reaches observation and advice, but no state-priced sale-timing or input decision consumes it; the payoff is bounded by the agent's own judgment and is not settled by the engine.

## Result

**Partially functional.** Costs and trial settlements are once and durable; the value-of-information payoff is not engine-settled. Not runtime-probed.
