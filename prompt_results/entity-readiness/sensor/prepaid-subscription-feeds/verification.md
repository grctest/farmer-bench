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

## Implementation verification (post-fix)

- Method: targeted unit regressions plus formatter; no full suite.
- Commands run:
  - `bun test tests/unit/entity-readiness/prepaid-subscription-feeds.test.ts` — **5 pass, 0 fail** (34 expect calls). Covers F-01 (day-1 residual 59,836c on a 60,000c `market_news`, 164c day-1 NAV drop, residual 0 at expiry with the advice fee restored, cancellation writes off the residual) and F-02 (covered `market_analyst` vs uncovered published sources in `subscribe` and `get_subscriptions`; uncovered source keeps its 15,000c fee and error band).
  - `bun test tests/unit/contractfixes-info.test.ts` — **6 pass, 0 fail** (existing paid-information contract guard).
  - `bunx biome check src/farmbench/engine/info-subscriptions.ts src/farmbench/tools/registry/info-economy.ts tests/unit/entity-readiness/prepaid-subscription-feeds.test.ts` — clean.
- Files changed: `src/farmbench/engine/info-subscriptions.ts` (`prepaidSubscriptionResidualCents`), `src/farmbench/engine/scoring.ts` (`collectRawSums` includes the subscription residual in the `prepaidExpenses` bucket), `src/farmbench/tools/registry/info-economy.ts` (`subscriptionCoverageReadout`, `prepaidResidualCents` in `subscribe` and `get_subscriptions`), `tests/unit/entity-readiness/prepaid-subscription-feeds.test.ts`.
- Stale audit note: the audit's `market_news` price of 24,000c in `stages.md` no longer matches the catalog's 60,000c; the regression tests assert the current price.
