# Catalog identity — Prepaid information subscriptions — current-source re-audit

**Stage bottom line: PASS.** Entity: the four `SUBSCRIPTION_CATALOG` feeds: `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk`. Findings carried: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG:32-85, durationDays: 365, subscriptionDefinition:92-100 | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-economy.ts:416-434 | source-verified (structure) |
| Executed | covered by trace fact 3 | info-economy.ts:505-542, :529-539 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | info-economy.ts:505-542, :529-539 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | info-economy.ts:505-542, :529-539 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | info-economy.ts:505-542, :529-539 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | info-economy.ts:505-542, :529-539 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG:32-85` defines exactly four feeds with id, price, `durationDays: 365`, noise multiplier, `coveredSourceIds` and lag reduction; `subscriptionDefinition:92-100` rejects an unknown id.
2. `subscribe` returns `UNKNOWN_ID` with available ids for a forged feed (`info-economy.ts:416-434`); price and coverage come from the catalog record, never the caller.
3. `get_subscriptions` (`info-economy.ts:505-542`) publishes the catalog beside active records and per-source fidelity multipliers (`:529-539`).

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.
