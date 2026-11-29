# Coverage-scoped benefit — Prepaid information subscriptions — current-source re-audit

**Stage bottom line: PASS.** Entity: the four `SUBSCRIPTION_CATALOG` feeds: `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk`. Findings carried: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | adviceSubscriptionMultiplier:245-280, :251-257, coveredNoiseMultiplier:222-238 | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-advice.ts:468-473 | source-verified (structure) |
| Executed | covered by trace fact 3 | info-economy.ts:529-539 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | info-economy.ts:529-539 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | info-economy.ts:529-539 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | info-economy.ts:529-539 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | info-economy.ts:529-539 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `adviceSubscriptionMultiplier:245-280` returns 1 when no active subscription covers the source id (`:251-257`) and otherwise multiplies only covering subscriptions of the matching kind (`coveredNoiseMultiplier:222-238`).
2. `get_advice` passes the resolved `source.kind` and `source.id` (`info-advice.ts:468-473`), so a weather feed cannot improve a market read.
3. `get_subscriptions` exposes the per-source result for all published sources (`info-economy.ts:529-539`), making the coverage boundary observable.

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.
