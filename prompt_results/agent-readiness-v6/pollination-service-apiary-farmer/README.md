# Pollination-service apiary (colonies rented out, no honey) - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the pollination revenue loop is real - contract offers from bloom windows, colony reservation on accept, cancellation with once-keyed deposit refund and seam release, rent-out cash direction (`debit cash / credit custom_work`), calibrated per-hive fees, booking-fee fallback, settlement deadline readouts and the `assertApiaryContracts` invariant. One narrow gap remains: a calendar-fallback offer carries no `fieldId`, so its delivery cannot be recorded.
- **Economic result:** **not established**. No fixed-seed pollination-only margin; the mixed reference is unprofitable on seeds 1-3.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Contract exposure | [stage-1-contract-exposure.md](stage-1-contract-exposure.md) | Fully functional |
| 2 | Colony reservation | [stage-2-colony-reservation.md](stage-2-colony-reservation.md) | Partially functional |
| 3 | Fee authority | [stage-3-fee-authority.md](stage-3-fee-authority.md) | Fully functional |
| 4 | Yield contribution | [stage-4-yield-contribution.md](stage-4-yield-contribution.md) | Fully functional |
| 5 | Recurrence and invariants | [stage-5-recurrence-invariants.md](stage-5-recurrence-invariants.md) | Fully functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
