# irrigated_120 — entity readiness audit

Single-parcel audit of `irrigated_120` (120 acres, soil class A+, 680,000¢/acre,
feature `irrigation_pivot`) in FarmBench.

## Verdict

**Overall: Partially functional.**

- **Technical support:** the parcel loads from the catalog, is purchasable and
  leasable/auctionable, carries real soil/history/zone/drainage/water state, and
  is valued in NAV. Irrigation is genuinely gated and settled for this
  `irrigation_pivot` parcel. The core lifecycle is wired end to end in source.
- **Economic result:** not sound. Financed purchase creates a land mortgage that
  is never amortized and is silently erased when the parcel is sold while the
  full net sale cash is credited to the seller (see IRR-F01). Entity
  profitability is **not** established; the scripted reference is not evidence
  for one seed.

Runtime behaviour was **not re-probed** (no dispatcher/harness run authorized).

## Fixed evidence setup

- Seed `42`, ruleset `standard`, opening scenario `standard diversified farm`,
  horizon 365 days. cell size n/a (not a `realism_v1` zone run).

## Stage documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-acquisition-lease.md](stage-01-identity-acquisition-lease.md) | 1–3 |
| [stage-02-soil-condition-history-zones.md](stage-02-soil-condition-history-zones.md) | 4–7 |
| [stage-03-drainage-auction-observation-sale.md](stage-03-drainage-auction-observation-sale.md) | 8–11 |
| [stage-04-profit-invariants.md](stage-04-profit-invariants.md) | 12 |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 1 High / 1 Medium / 3 Low
- [verification.md](verification.md) — what was and was not verified
