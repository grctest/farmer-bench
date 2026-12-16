# Verification record: prepaid subscription feeds

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats.

## Source files inspected

- `src/farmbench/engine/info-subscriptions.ts` (`SUBSCRIPTION_CATALOG` `:32-85`; `subscriptionDefinition` `:92`; `createActiveSubscription` `:103`; `hasActiveSubscription` `:150`; `subscriptionNoiseMultiplier` `:162`; `advisedVisitCostCents` `:176`; `advisedLagDays` `:194`; `scoutingSubscriptionMultiplier` `:211`; `adviceSubscriptionMultiplier` `:256`)
- `src/farmbench/tools/registry/info-economy.ts:516-560`
- `src/farmbench/tools/registry/observe.ts:29`

## Limits

- No 365-day run proves repeatability or economics; the amortisation finding is an accounting observation from the purchase path.
