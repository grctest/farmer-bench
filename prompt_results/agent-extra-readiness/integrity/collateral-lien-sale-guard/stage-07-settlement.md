# Stage 7 - Settlement

Confirm any waiver fee or rate step-up is posted to the ledger and changes cash.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Waiver fee hits the ledger | Yes | `src/farmbench/engine/lender.ts:1016-1032` | source-verified |
| Cash reflects the posting | Yes | `src/farmbench/engine/lender.ts:1036-1039` | source-verified |
| Step-up reaches the interest rate | Yes | `src/farmbench/engine/finance/lending-night.ts:79-98` | source-verified |
| Step-up resets on clean record | Yes (only if no breaches) | `src/farmbench/engine/lender.ts:988-999` | source-verified |

## Per-stage trace

- **Tool/schema**: n/a; settlement is inside `checkLenderCovenants`.
- **Registration/availability**: Night finance.
- **Handler**: `postLedgerEntry(next.ledger, clock, 'Covenant waiver request (<year>)', [professional_fees debit, cash credit])`.
- **Engine mutation**: `finance.cashCents` set from `accountBalanceCents(ledger,'cash')`.
- **Scheduler/Night caller**: `covenantsNight`.
- **Persisted state/invariants**: ledger stays balanced; `cashCents` equals ledger cash, satisfying the hub invariant in `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Observation/alert**: notice only as a secondary signal; the primary effect is the ledger.
- **Ledger/NAV**: cash and NAV drop by the fee; the rate step-up raises future interest.
- **Source symbol**: `src/farmbench/engine/lender.ts#checkLenderCovenants`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`.
- **Evidence class**: source-verified.

## What works

The fee and the step-up both reach settlement: cash falls and the line rate rises. The step-up resets to zero only when there are no breaches, which is correct when the record is clean.

## What is broken or missing

The reset at `:988-999` is unreachable while the permanent marker keeps a breach alive (F14-1), so the step-up never resets.

## Fix

F14-1.
