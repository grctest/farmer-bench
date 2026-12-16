# Stage 8 — Failure modes and recovery (collateral/lien)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Failure | Behavior | Result |
|---|---|---|
| Unknown collateral | `UNKNOWN_COLLATERAL` | Pass |
| Stored grain without receipt | `INELIGIBLE_COLLATERAL` with enabling tool | Pass |
| Release before payoff | `PAYOFF_REQUIRED` with `pay_off_lien` | Pass |
| Release of unpledged id | `NOT_PLEDGED` with `pledge_collateral` | Pass |
| Payoff without cash | `INSUFFICIENT_FUNDS` with shortfall and `borrow_operating_line` | Pass |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` and a recoverable enabling path | Pass |
| Recovery after refusal | The refusal permanently records a covenant breach, so the side effect is not recoverable | **Fail (LIEN-A)** |
| Duplicate payoff | `hasLienPayoff` → `alreadyPaid` with zero cents | Pass |

Trace: `pay_off_lien`, `release_lien`, sale handlers at stage 5. LIEN-A is the only failure-mode defect.
