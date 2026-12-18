# Stage 4 — Repayment and default (emergency microloan)

Verdict: **Partially functional**. Evidence class: **source-verified** (no runtime probe).

## Evidence matrix

| Gate / claim | Source evidence | Result |
|---|---|---|
| Draw publishes a due day | `finance.ts#requestEmergencyMicro:764-767` sets `dueDay = day + 10`, adjusts `dueYearIndex` across year boundary, and sets `crossesYearBoundary`; response publishes both at `finance.ts:618-620` | Pass |
| Due-day repayment clears once | `finance.ts#serviceDueTermLoans:641-732` runs immediately after accrual in `lending-night.ts:89`; removes the loan and posts `term_loan` debit / `cash` credit of `balanceCents` once (`:702-729`) | Pass |
| Voluntary repayment tool | `tools/registry/finance.ts#repay_term_loan:636-731` supports `loanId`/`loan_id`, full or partial amount, `ALREADY_CLOSED`, `UNKNOWN_LOAN`, `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`; engine `finance.ts#repayTermLoan:854-952` | Pass |
| Accrued charge paid before principal | `finance.ts#repayTermLoan:878-883` splits the payment into interest portion then principal; `clearedDefault` on full close (`:886`) | Pass |
| Due deadline disclosed with enabling tool | `observe-alerts.ts:694-704` pushes `term_loan:due:<id>` with `enablingTool: 'repay_term_loan'` for micro loans | Pass |
| Due reminders | `finance/compliance-night.ts:177-201` emits `EMERGENCY_LOAN_DUE` notices at 7 and 1 days out, deduped by loan id | Pass |
| Missed deadline outcome is specific and non-destructive | `finance.ts#serviceDueTermLoans:682-700` calls `credit.ts#recordLoanDefaultConsequences:667-677` (rating band down + lender reputation hit), sets `defaultedLoanId` and a `term_loan_default_settled:<id>` funds marker; loan stays in state, later nights skip it | Pass |
| Default is observable | `credit.ts#emergencyMicroCreditObservation:219-260` publishes `defaultReceipt` with `outstandingCents`, `lenderStanding`, `creditRating`, `enablingTool: 'get_insolvency_status'` | Pass |
| No harness crash in source paths | All handler and engine branches return structured codes; `repayTermLoan` errors are caught and classified at `finance.ts:722-728` | Pass |
| Refinance cannot escape the due-day contract | `tools/registry/finance.ts#refinance_loan:779-867` accepts a micro loan, mints `<id>-refi-<n>` which still starts with `EMERG-MICRO-`, sets `annualInterestBps = 0 + 100`, and sets `dueYearIndex = loan.dueYearIndex + 1` (past the 365-day horizon) | **Gap — EM-REFI (High)** |
| Late-season draw within horizon | `crossesYearBoundary` loan matures next crop year and cannot be serviced in this run; disclosed via response flag and `MICRO_LOAN_CROSS_YEAR` notice (`finance.ts:803-820`) | Caveat (disclosed, not a finding) |

## Complete trace

| Stage element | Symbol / file | Effect | Class |
|---|---|---|---|
| Public tool | `request_emergency_micro` (`finance.ts:530`), `repay_term_loan` (`finance.ts:636`), `refinance_loan` (`finance.ts:739`) | Three relevant verbs | source-verified |
| Handler | `finance.ts#request_emergency_micro:536`, `#repay_term_loan:642`, `#refinance_loan:744` | Validate and return replacement state | source-verified |
| Engine mutation | `finance.ts#requestEmergencyMicro`, `#repayTermLoan`, `#serviceDueTermLoans`, `credit.ts#recordLoanDefaultConsequences` | Open / close / default / standing effect | source-verified |
| Night caller | `finance/lending-night.ts#interestAccrualNight:88-89` (accrue then service); `finance/compliance-night.ts:181` (reminders) | Fixed order | source-verified |
| Observation | `observe-alerts.ts:694-704`, `credit.ts#emergencyMicroCreditObservation:219-260`, `observe.ts:4330,4401` | Due deadline + default receipt visible | source-verified |
| Ledger effect | Repayment: `term_loan` debit / `cash` credit (`finance.ts:712-725`); voluntary repayment same pair (`finance.ts:930-937`); default posts no cash write-off and keeps the loan balance (`finance.ts:683-700`) | Balanced | source-verified |
| Exact source symbol | `finance.ts#serviceDueTermLoans`, `#repayTermLoan`, `#termLoanRepaidKey`, `#termLoanDefaultSettled`; `credit.ts#recordLoanDefaultConsequences`; `finance.ts#refinance_loan` handler | — | source-verified |

## Arithmetic note (source-derived, not runtime)

`REFINANCE_FEE_PCT = 0.01` and `REFINANCE_RATE_STEP_UP_BPS = 100`
(`src/farmbench/engine/lender.ts:38,41`). Refinancing a micro draw of balance `B`
therefore creates a loan of `B + round(0.01·B)` with `annualInterestBps = 100`, a
due day one crop year later, no `principalCents` and no
`microInterestChargedThroughDay`. Both `accrueTermLoanInterest` (daily, on 100 bps) and
`accrueEmergencyMicroInterest` (prefix match, fallback charge day at the new due day)
apply to that single row — see EM-REFI.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **EM-REFI** (High).
