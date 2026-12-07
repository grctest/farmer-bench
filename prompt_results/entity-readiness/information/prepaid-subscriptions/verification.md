# Verification - prepaid information subscriptions

## Fixed setup

- Seed: 42
- Ruleset: current (`src/farmbench` as checked out)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe, test run, model provider or lat CLI; `rg`
  and the lat CLI are not installed here).

## What was verified (source-verified)

- Catalog identity and caller rejection: `SUBSCRIPTION_CATALOG` (info-subscriptions.ts:32-85),
  `subscriptionDefinition` (:92-100), `subscribe` (info-economy.ts:451-546).
- Purchase/term/dedupe: `createActiveSubscription` (info-subscriptions.ts:103-120),
  `hasActiveSubscription` (:146-154), `pruneExpiredSubscriptions` (:138-143),
  info-economy.ts:480-527.
- Coverage-scoped benefit: `adviceSubscriptionMultiplier` (info-subscriptions.ts:252-287),
  `coveredNoiseMultiplier` (:229-245), `subscriptionNoiseMultiplier` (:158-169),
  `scoutingSubscriptionMultiplier` (:207-222); consumed info-advice.ts:549-567,
  info-economy.ts:652-660, :952-954.
- Lag and visit cost: `advisedLagDays` (info-subscriptions.ts:190-204),
  `advisedVisitCostCents` (:172-182); consumed info-advice.ts:445-450, :537-542, :578.
- Expiry: `activeSubscriptions` (info-subscriptions.ts:123-136), `infoNotExpired`
  (info-state.ts:324-332), renewal visibility info-advice.ts:407-430.
- Persistence/invariants: invariants-community.ts:287-289,
  invariants-sensing-marketing-water.ts:582-589.

## What could not be verified

- Whether any subscription pays back over a season - needs a fixed-seed run (not authorised).
- Runtime behaviour of any dispatcher path - source proves wiring only.
- Actual delivery timing of lagged signals - scheduler not run.

## Queries used

`grep` for `buy_subscription|get_subscriptions|subscribe`,
`createActiveSubscription|hasActiveSubscription|pruneExpiredSubscriptions`,
`advisedLagDays|advisedVisitCostCents|adviceSubscriptionMultiplier`,
`subscriptionRecords|\.subscriptions\b`,
`PUBLISHED_ADVICE_SOURCES`, plus `read` of info-subscriptions.ts, info-advice.ts,
info-economy.ts, info-state.ts and info-network.ts.
(`rg` unavailable; the repository `grep` tool was used.)

## Evidence-class summary

| Class | Use |
| --- | --- |
| source-verified | all matrix rows and findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | prompt caveat that no matching readiness audit exists; `pruneExpiredSubscriptions` has no separate live caller (it has one, info-economy.ts:480) |
