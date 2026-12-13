# Stage 5 - Solvency and NAV

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Ledger and NAV

- Draw: `issueTermLoan` posts `cash` debit / `term_loan` credit for the drawn cents.
- Period charge: `interest` debit / `term_loan` credit.
- Repayment: `term_loan` debit / `cash` credit.
All are balanced through `postLedgerEntry`; `finance.cashCents` is re-derived after each.

`computeNav` reads the ledger liability accounts (`term_loan`, `operating_loan`, ...), so
the micro balance and its capitalized interest are counted once as a liability and the drawn
cash once as an asset. No double count.

## Debt counter - EM-06

`finance.debtCents` is the counter read by credit and covenant code (for example
`covenantInputsFromState` uses `state.finance.debtCents` for debt-to-NAV and current
liabilities). Neither `issueTermLoan` nor `accrueEmergencyMicroInterest` updates it (the post
effect only updates cash), while `borrowOperatingLine` and `accrueTermLoanInterest` do. So the
emergency loan and its interest are invisible to debt-based gates: leverage is understated
and `AT_CREDIT_LIMIT` distress may not see the micro debt.

## Second season

The sequence counter persists in `programsState.funds`, so a second season's draw cannot reuse a closed loan id. The loan itself is removed on repayment.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Balanced postings | `issueTermLoan`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans` | source-verified |
| NAV reads the ledger | `scoring.ts#computeNav` | source-verified |
| `debtCents` not synced | `effects.ts#applyEffect('post')`; `issueTermLoan` | source-verified |
| Ids persist across seasons | `emergency_micro_seq` | source-verified |

## Verdict

Partially functional: NAV reconciles, but the debt counter diverges from the ledger (EM-06).
