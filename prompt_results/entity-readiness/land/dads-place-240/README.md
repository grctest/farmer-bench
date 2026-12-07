# dads_place_240 — entity readiness audit

Single-parcel audit of `dads_place_240` (240 acres, soil class B+, 790,000¢/acre,
no special features) in FarmBench.

## Verdict

**Overall: Partially functional.**

- **Technical support:** the parcel loads, is purchasable and auctionable,
  carries real soil/history/zone/drainage state, is valued in NAV, and the
  financed-purchase LTV clamp is enforced. The core lifecycle is wired in
  source. With no `irrigation_pivot`/`home_yard` feature, `parcelSupportsIrrigation`
  is false, so this parcel cannot obtain a default water right (by design).
- **Economic result:** not sound. The financed-purchase mortgage is never
  amortized and is erased on sale while full net proceeds are credited
  (DAD-F01). At 189,600,000¢ list, the 20% LTV floor is 37,920,000¢ down, so
  reachability is cash-constrained. Entity profitability is **not** established.

Runtime behaviour was **not re-probed**.

## Fixed evidence setup

- Seed `42`, ruleset `standard`, opening scenario `standard diversified farm`,
  horizon 365 days.

## Stage documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-acquisition-lease.md](stage-01-identity-acquisition-lease.md) | 1–3 |
| [stage-02-soil-condition-history-zones.md](stage-02-soil-condition-history-zones.md) | 4–7 |
| [stage-03-drainage-auction-observation-sale.md](stage-03-drainage-auction-observation-sale.md) | 8–11 |
| [stage-04-profit-invariants.md](stage-04-profit-invariants.md) | 12 |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 1 High / 1 Medium / 3 Low
- [verification.md](verification.md)
