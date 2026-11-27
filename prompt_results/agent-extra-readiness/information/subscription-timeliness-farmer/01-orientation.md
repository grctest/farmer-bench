# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface available subscriptions and their enabling tool?

**Source-verified — yes.** `src/farmbench/engine/observe.ts#buildObservation` (lines 2365-2416) publishes an `infoView` containing `subscriptionIds` (active), `noiseMultiplier` (`subscriptionNoiseMultiplier`), `coveredSourceIds`, `availableSubscriptions` (from `SUBSCRIPTION_CATALOG` with `costCents`, `noiseMultiplier`, `durationDays`, `coveredSourceIds`) and `enablingTool: 'get_advice'`. `get_observation` (`registry/observe.ts:301`) spreads that view. The `subscribe` action is registered at order 80 (`registry/info-economy.ts#subscribe`, domain `observe`, phase `*`) and `get_subscriptions` at 80.5 publishes `subscriptions` plus the catalog and an aggregate `noiseMultiplier` (lines 511-527).

**Nuance:** the "enabling tool" in the observation points to `get_advice`, not `subscribe`. A read that wants a covered source waived must itself discover `subscribe` from the registry (it is registered and schema-advertised). The `SUBSCRIPTION_CATALOG` has four closed offerings: market_news 24,000c, weather_premium 18,000c, agronomy_service 42,000c, advisory_desk 60,000c, all 365 days.

**Verdict:** functional. **Fix (Low):** add `enablingTool: 'subscribe'` to the `infoView` subscription block so the purchase path is as discoverable as the read path.
