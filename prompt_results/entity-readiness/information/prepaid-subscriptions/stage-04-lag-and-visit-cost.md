# Lag and visit cost — Prepaid information subscriptions — current-source re-audit

**Stage bottom line: PASS.** Entity: the four `SUBSCRIPTION_CATALOG` feeds: `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk`. Findings carried: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | advisedVisitCostCents:165-175, advisedLagDays:183-197 | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-advice.ts:354,393,456 | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `advisedVisitCostCents:165-175` returns 0 only when a subscription covers `sourceId`; `advisedLagDays:183-197` subtracts the largest covered reduction and floors at 0.
2. `get_advice` applies both to the real charge and staged delivery (`info-advice.ts:354,393,456`), so the read's timeliness and cost change with the feed.
3. No hidden advice truth is disclosed: `adviceObservation` publishes a bounded noisy value and error band.

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.
