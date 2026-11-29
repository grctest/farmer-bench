# Expiry and recurrence — Prepaid information subscriptions — current-source re-audit

**Stage bottom line: PARTIAL (PS-01, PS-02).** Entity: the four `SUBSCRIPTION_CATALOG` feeds: `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk`. Findings carried: PS-01, PS-02.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | activeSubscriptions:123-136 | source-verified (structure) |
| Reachable | covered by trace fact 2 | enablingTool:'subscribe', info-value.ts:134-140, observe.ts:605 | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `activeSubscriptions:123-136` uses the shared `infoNotExpired` predicate on `expiresYearIndex/expiresDay`; an expired feed stops benefiting advice, lag and fee waivers.
2. `get_info_value` publishes catalog subscription pricing with `enablingTool:'subscribe'` (`info-value.ts:134-140`) and `get_weather_forecast` names `subscribe` when premium is absent (`observe.ts:605`).
3. PS-01: expired records are retained and counted against `MAX_SUBSCRIPTIONS = 12`. PS-02: `get_advice` gives no renewal hint after expiry.

## Verdict for this stage

PARTIAL (PS-01, PS-02). All mechanics above are source-verified; runtime behavior was not re-probed.
