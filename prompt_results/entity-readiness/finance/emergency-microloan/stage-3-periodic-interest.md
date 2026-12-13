# Stage 3 - Periodic interest

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Trace

`lending-night.ts#interestAccrualNight` calls
`finance.ts#accrueEmergencyMicroInterest(next, clock)` before `serviceDueTermLoans`.

For each loan with the micro prefix that is not default-settled:
- `absoluteDay = yearIndex*365 + day`;
- `chargedThrough = loan.microInterestChargedThroughDay ?? dueOrdinal - 10`;
- if `absoluteDay < chargedThrough + 10`, skip (once per 10-day period, not per tick);
- else charge `emergencyMicroLoanInterestCents(balance, 1) =
  round(balance * 0.08 * 1)`, add it to `balanceCents`, stamp
  `microInterestChargedThroughDay = absoluteDay`, and post one balanced entry
  (`interest` debit / `term_loan` credit).

The draw stamps `microInterestChargedThroughDay` at the draw day, so the first charge lands ten
days later. Caller rates cannot enter: there is no rate argument, and the rate is the
constant `EMERGENCY_MICRO_PERIOD_PCT = 0.08` over `EMERGENCY_MICRO_PERIOD_DAYS = 10`.

## Rate disclosure - EM-05

The loan row is issued with `annualInterestBps: 0` (`requestEmergencyMicro` ->
`issueTermLoan`), and the tool echoes `annualInterestBpsPosted: 0`. The true charge is 8%
per 10 days (292% annual equivalent, published as `annualEquivalentPct`). Any downstream
reader that prices the loan from `annualInterestBps` (credit/lender readouts, refinance,
covenant or report code) sees a zero-rate loan. `accrueTermLoanInterest` would also compute
zero for it if the micro pass did not exist.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Once per 10-day period | `accrueEmergencyMicroInterest` 589-606 | source-verified |
| Flat rate, no caller input | `credit.ts` constants; function signature | source-verified |
| Balanced posting | `applyEffects` post entries | source-verified |
| Loan row rate is zero | `annualInterestBps: 0` at issue; `annualInterestBpsPosted: 0` | source-verified |

## Verdict

Partially functional: the period charge is correct and live, but the persisted rate authority is wrong (EM-05).
