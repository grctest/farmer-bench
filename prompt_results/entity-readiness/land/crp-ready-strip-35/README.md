# crp_ready_strip_35 — entity readiness audit

Single-parcel audit of `crp_ready_strip_35` (35 acres, soil class C,
180,000¢/acre, feature `program_eligible`) in FarmBench.

## Verdict

**Overall: Partially functional.**

- **Technical support:** the parcel loads, is purchasable/auctionable, carries
  real soil/history/zone/drainage state, is valued in NAV, and the CRP
  conservation path is a genuine loop: `enroll_crp` (feature + tenure + timely
  acreage-report gates) records `crp:<parcelId>`, blocks cash-crop planting, and
  Night pays the capped annual rental (with breach clawback). The core lifecycle
  is wired in source.
- **Economic result:** not sound. The financed-purchase mortgage is never
  amortized and is erased on sale while full net proceeds are credited
  (CRP-F01). Entity profitability is **not** established.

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

- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 1 High / 1 Medium / 4 Low
- [verification.md](verification.md)
