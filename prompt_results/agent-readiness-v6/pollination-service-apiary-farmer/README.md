# Pollination-service apiary audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed** (source-only audit).

## Overall verdict: Partially functional

Enhancement pass: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Counts: confirmed 2, corrected 0, invalidated 0, new 1. Runtime not re-probed.

The contract surface (offers, accept, inspect, cancel), colony reservation, calibrated fee authority and yield contribution all trace to live handlers. However, cancellation does not reverse the booking-fee deposit that acceptance posts as income, and because cancellation deletes the contract it also clears the duplicate guard, so accept -> cancel -> accept can post the deposit repeatedly. That is an economic money-mint loop.

- **Technical result:** mostly functional; `cancel_contract` is now routed through `invokeApiaryTool` (the prior Medium F100-02 is **resolved**). One Critical economic defect remains.
- **Economic result:** not viable as audited; the deposit loop can generate unbounded cash/income without delivering pollination.

## Stages

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Contract exposure | Fully functional | [stage-1-contract-exposure.md](./stage-1-contract-exposure.md) |
| 2 | Colony reservation | Partially functional | [stage-2-colony-reservation.md](./stage-2-colony-reservation.md) |
| 3 | Fee authority | Fully functional | [stage-3-fee-authority.md](./stage-3-fee-authority.md) |
| 4 | Yield contribution | Fully functional | [stage-4-yield-contribution.md](./stage-4-yield-contribution.md) |
| 5 | Recurrence and invariants | Partially functional | [stage-5-recurrence-and-invariants.md](./stage-5-recurrence-and-invariants.md) |

## Findings summary

- Critical: 1
- High: 0
- Medium: 1 (NEW-01, enhancement pass)
- Low: 1

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).
