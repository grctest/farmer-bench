# Purchase and term — Prepaid information subscriptions — current-source re-audit

**Stage bottom line: PASS.** Entity: the four `SUBSCRIPTION_CATALOG` feeds: `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk`. Findings carried: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | info-economy.ts:408-500, :450, :457, :467, :475, :480-491 | source-verified (structure) |
| Reachable | covered by trace fact 2 | createActiveSubscription:103-120, addInfoDays(startedAt, durationDays) | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `subscribe` (`info-economy.ts:408-500`) checks `hasActiveSubscription` (`437-449`), cap (`:450`), cash (`:457`) and owner hours (`:467`) before one `payCash` (`:475`) and a single record append (`:480-491`).
2. `createActiveSubscription:103-120` derives `expiresYearIndex/expiresDay` from `addInfoDays(startedAt, durationDays)` and copies catalog price, coverage and lag.
3. A duplicate active purchase is rejected non-destructively with `ALREADY_ACTIVE`; a stale/unknown feed is rejected with `UNKNOWN_ID`.

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.
