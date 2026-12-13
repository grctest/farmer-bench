# Prepaid information subscriptions readiness audit

Entity group: the four prepaid feeds in `SUBSCRIPTION_CATALOG` (`market_news`, `weather_premium`,
`agronomy_service`, `advisory_desk`) as purchased, source-bound entities that waive covered-source
fees and reduce lag and noise only for the sources they cover.

**Overall verdict: Fully functional** (technical support), with four Low findings.

- Technical support: **Fully functional.** Catalog lookup, a single cash posting, unique per-feed
  identity, inclusive 365-day expiry, source-scoped fee waiver, lag reduction, source-scoped noise
  reduction, bounded state invariants and expiry-driven loss of benefit are all live and
  source-verified. No Medium-or-higher defect was found. The gaps are observability polish
  (no expiry notice), an invariant that bounds rather than pins catalog terms, one boundary-accepted
  but ignored argument, and a dead capacity constant.
- Economic result: **Not demonstrated.** Source arithmetic suggests `market_news` (24,000¢) can pay
  back on a single 50,000¢ analyst read it waives, while `advisory_desk` (60,000¢) waives only two
  zero-fee sources and `weather_premium` (18,000¢) waives a 2,000¢ fee. No committed artifact or
  fixed-seed run measures the returns.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario
(`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is
**not re-probed**; each feed's coverage was checked separately against the catalog.

Stage documents:

- [stage-01-catalog-identity.md](stage-01-catalog-identity.md)
- [stage-02-purchase-term.md](stage-02-purchase-term.md)
- [stage-03-coverage-scoped-benefit.md](stage-03-coverage-scoped-benefit.md)
- [stage-04-lag-visit-cost.md](stage-04-lag-visit-cost.md)
- [stage-05-expiry-recurrence.md](stage-05-expiry-recurrence.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 0 Medium · 6 Low** (PS-01..PS-06).
