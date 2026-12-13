# Market-data terminal (`market_terminal`) readiness audit

Entity: the `market_terminal` row in `SENSOR_CATALOG` becomes one purchased, farm-wide terminal
whose published 0.7 noise band reduces price-advice error on covered reads without becoming a price
authority.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional.** Acquisition, farm-wide install, duplicate guard,
  noise reduction on price advice, bounded advice-led sale pricing and single NAV posting are live
  and source-verified. A farm-wide terminal bought with a `fieldId` is silently dead for market
  noise and blocks any replacement for its 1,825-day life; the quantity bypass, lifetime capacity
  cap and bundled-catalog divergence are shared with the other sensor audits.
- Economic result: **Not demonstrated.** 12,000¢ posts once and NAV carries the terminal at cost
  (book-neutral), but the forced-liquidation basis halves it (`FORCED_LIQUIDATION_HAIRCUTS.sensors =
  0.5`, `scoring.ts:1097`), a −6,000¢ forced-NAV hit; the payoff is a ≤1% bounded improvement to
  advice-led sale quotes and is unmeasured.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario
(`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is
**not re-probed**; every claim is source-verified unless labelled otherwise.

Stage documents:

- [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md)
- [stage-02-farm-wide-install.md](stage-02-farm-wide-install.md)
- [stage-03-noise-reduction-authority.md](stage-03-noise-reduction-authority.md)
- [stage-04-decision-reach.md](stage-04-decision-reach.md)
- [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 4 Medium · 5 Low** (MT-01..MT-09).
