# Entity readiness: prepaid information subscriptions

Audit of the four prepaid feeds in `SUBSCRIPTION_CATALOG` (`market_news`, `weather_premium`,
`agronomy_service`, `advisory_desk`) as purchased, source-bound entities that waive covered-source
fees and reduce lag/noise only for the sources they cover.

- Prompt: `prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime behaviour **not re-probed**.
- Overall verdict: **Partially functional**
- Technical-support result: catalog, purchase/term, source-bound coverage, lag and visit-cost
  effects, and expiry all exist in source and are consistent with the docs. The entity's own
  status tool (`get_subscriptions`) hides expired feeds and gives no renewal hint, so the
  "observable and recoverable" gate is only met through `get_advice`.
- Economic result: **Not verified**. Fees can be large relative to waived visit fees; no
  fixed-seed run was performed.

## Enhancement pass

- Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).
- 7 original findings: 5 confirmed, 2 corrected (SUB-01 scope, SUB-06 citation), 0 invalidated; 0 new.
- Counts unchanged: **0 Critical / 0 High / 1 Medium / 6 Low**.

## Documents

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | Catalog identity |
| [stage-02-purchase-term.md](./stage-02-purchase-term.md) | Purchase and term |
| [stage-03-coverage-scoped-benefit.md](./stage-03-coverage-scoped-benefit.md) | Coverage-scoped benefit |
| [stage-04-lag-visit-cost.md](./stage-04-lag-visit-cost.md) | Lag and visit cost |
| [stage-05-expiry-recurrence.md](./stage-05-expiry-recurrence.md) | Expiry and recurrence |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | What was verified, how, and what could not be |

## Key source symbols

- `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` (info-subscriptions.ts:32-85)
- `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription` (:103-120)
- `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier` (:252-287)
- `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` (:190-204)
- `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (:172-182)
- `src/farmbench/engine/info-subscriptions.ts#hasActiveSubscription` (:146-154)
- `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions` (:138-143)
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`subscribe` :451, `get_subscriptions` :550)
- `src/farmbench/tools/registry/info-advice.ts` (`get_advice` :238; coverage/lag :445-554)
