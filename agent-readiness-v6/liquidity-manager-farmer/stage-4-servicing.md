# Stage 4: Servicing — liquidity-manager-farmer

## Stage verdict

Partially functional (interest/service live; repayment lacks cash gate — source-verified)

## Scope

`repay_operating_line`, `refinance_loan`, Night interest accrual, term service, micro period charges, automatic line draws and overdraft distress.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `repay_operating_line` and `refinance_loan` (finance, M/A/E) — registered mutations; `borrow_operating_line` reused by Night | source-verified |
| Provider schema / fallback / aliases | Handlers read `amountCents`, `loanId`/`loan_id`; ids mirrored by `normalizeToolArgKeys` | source-verified |
| Dispatcher validation | Dispatcher phase/external-labor/bankruptcy gates and typed validation before handler | source-verified |
| Handler | `finance.ts#repayOperatingLine#refinanceLoan`; `lending-night.ts#interestAccrualNight` → `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `borrowOperatingLine` | source-verified |
| Engine mutation | Ledger postings debit/credit cash and the debt accounts; `finance.cashCents` and `debtCents` updated once per operation | source-verified |
| Scheduler / Night caller | `interestAccrualNight` is called by `createFinanceSystem`; `applyOverdraftDistress` posts a distress fee and rating event | source-verified |
| Persisted state / invariants | Term-loan ids, `microInterestChargedThroughDay`, `negativeCashDays` and ledger balance are invariant-checked | source-verified |
| Observation / alert | `get_lender_status`, `get_credit_status` and observation deadlines expose due loans and overdraft warnings | source-verified |
| Ledger / NAV / scoring | Each accrual/service posts once; debt and cash reconcile in `computeNav`; `bankruptcyReason` uses default/payment-failure/insolvency signals | source-verified |

## Positive path

A term loan accrues interest nightly, services on its due day via a balanced posting, an emergency micro draws once with a flat 10-day charge, and a negative cash balance draws the operating line automatically within available credit.

## Negative / guard path

A repayment larger than cash currently drives cash negative (finding M-34-4); refinancing a defaulted loan returns `VALIDATION_ERROR`; maturity crossing a year boundary uses `creditYearAndDay`.

## Exact source citations

- src/farmbench/engine/finance.ts#repayOperatingLine#refinanceLoan#serviceDueTermLoans#accrueEmergencyMicroInterest
- src/farmbench/engine/finance/lending-night.ts#interestAccrualNight
- src/farmbench/engine/credit.ts#applyOverdraftDistress

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-34-4 (Medium)** — Repayment is not cash-gated.
