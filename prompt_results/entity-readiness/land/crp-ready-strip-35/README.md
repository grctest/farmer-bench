# crp_ready_strip_35 — entity readiness audit

Single-parcel audit of `crp_ready_strip_35` (35 acres, soil class C,
180,000¢/acre, feature `program_eligible`) in FarmBench.

## Verdict

Original verdict: **Partially functional** -> Enhanced verdict: **Partially functional**.

- **Technical support:** the parcel loads, is purchasable/auctionable, carries
  real soil/history/zone/drainage state, is valued in NAV, and the CRP
  conservation path is a genuine loop: `enroll_crp` (feature + tenure + timely
  acreage-report gates) records `crp:<parcelId>`; cash-crop planting stays
  possible by free-will design but is recorded as a `crp_planting` violation,
  and Night then withholds the rental, fines (accruing the unpaid remainder) and
  unenrolls the parcel; otherwise Night pays the capped annual rental. The core
  lifecycle is wired in source.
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

- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 1 High / 1 Medium / 5 Low
- [verification.md](verification.md)

## Enhancement pass

Re-verified all 6 findings against current source: **5 confirmed / 1 corrected / 0 invalidated / 1 new** (Low: CRP application survives a parcel sale). CRP-F01 stays High: the dispatcher rejects the financed buy with `INVARIANT_VIOLATION`, so the sale mint is not reachable from a clean run. Runtime not re-probed.
