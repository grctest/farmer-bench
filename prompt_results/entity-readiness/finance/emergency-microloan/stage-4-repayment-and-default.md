# Stage 4 — Repayment and default

## Scope

A due-day repayment clears the loan once; a missed deadline produces a specific non-destructive outcome and standing effect.

## End-to-end trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `repay_term_loan` (finance, phase `M/A/E`); accepts `loanId`/`loan_id` and optional `amountCents`/`amount`; description names the emergency micro draw | `src/farmbench/tools/registry/finance.ts` line 697 (description line 700) | source-verified |
| Handler | Rejects unknown loan (`UNKNOWN_LOAN`), already-closed id (`ALREADY_CLOSED` from the persisted repaid key), non-integer/negative amount (`VALIDATION_ERROR`), and insufficient cash (`INSUFFICIENT_FUNDS`, `enablingTool: 'borrow_operating_line'`). Calls `repayTermLoan` with the loan balance when the amount is omitted | `src/farmbench/tools/registry/finance.ts` lines 697–795 | source-verified |
| Engine mutation | `repayTermLoan` clamps payment to balance, rejects cash shortfall, splits accrued charge before principal, removes the loan on full payment, clears `defaultedLoanId` when it closes that loan, and stamps `term_loan_repaid:<loanId>` on the funds seam | `src/farmbench/engine/finance.ts#repayTermLoan` line 901 | source-verified |
| Due-day servicing | `serviceDueTermLoans` sorts due loans, auto-draws the operating line up to `operatingLineCents - debtCents` to cover the balance, then pays in full if cash covers it; otherwise records a default once | `src/farmbench/engine/finance.ts#serviceDueTermLoans` line 688 | source-verified |
| Night caller | `interestAccrualNight` calls `accrueEmergencyMicroInterest` then `serviceDueTermLoans`; the finance system only runs at night | `src/farmbench/engine/finance/lending-night.ts` lines 111–112; `src/farmbench/engine/finance-system.ts` line 180 | source-verified |
| Default consequences | `recordLoanDefaultConsequences` applies the `defaulted_loan` credit-rating event and a lender reputation hit (`recordDefaultReputation`, 25 or 30 points depending on balance); `serviceDueTermLoans` sets `defaultedLoanId` and the persisted `term_loan_default_settled:<loanId>` marker and keeps the loan in `termLoans` | `src/farmbench/engine/finance.ts` lines 717–742; `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` line 684; `src/farmbench/engine/reputation.ts#recordDefaultReputation` line 262 | source-verified |
| Solvency gate | `bankruptcyReason` returns `'loan_default'` first whenever `defaultedLoanId` is set; the forced-liquidation basis then applies | `src/farmbench/engine/scoring.ts#bankruptcyReason` line 1910 | source-verified |
| Observation | `emergencyMicroCreditObservation` publishes each open loan's `balanceCents`, `dueYearIndex`, `dueDay`, `defaulted` flag, and a `defaultReceipt` with `loanId`, `outstandingCents`, `lenderStanding`, `creditRating` and `enablingTool: 'get_insolvency_status'` | `src/farmbench/engine/credit.ts` lines 187–260 | source-verified |
| Reminders and payable wall | `statusNoticesNight` emits deduplicated `EMERGENCY_LOAN_DUE` notices at 7 days and 1 day out, naming `repay_term_loan`; `upcomingObligationItems` includes each term loan; `observe-alerts` emits a `term_loan_due` alert with `repay_term_loan` for an emergency loan | `src/farmbench/engine/finance/compliance-night.ts` lines 177–199; `src/farmbench/engine/finance/obligations-night.ts` lines 170–181; `src/farmbench/engine/observe-alerts.ts` lines 895–909 | source-verified |
| Ledger effect | Repayment posts `term_loan` debit / `cash` credit; auto-service Night payment posts the same. Default posts no ledger entry (the pre-existing loan balance remains). | `src/farmbench/engine/finance.ts` lines 954–975, 760–780 | source-verified |
| Dispatcher gate | Once `bankruptcyReason(state)` is non-null, `invokeTool` rejects non-read tools with `BANKRUPT` (and `isTerminatedCallBlocked` returns true for `repay_term_loan`) | `src/farmbench/runner/dispatcher.ts` lines 1325–1335; `src/farmbench/runner/invoke-guards.ts` lines 17–24 | source-verified |

### Path walk-through

1. **On-time repayment:** During any `M/A/E` phase before (or on) the due day, `repay_term_loan({ loanId })` calls `repayTermLoan`, which checks cash, posts `term_loan` debit / `cash` credit, removes the loan, stamps the repaid key, and returns `closed: true`, `clearedDefault`. A second call returns `ALREADY_CLOSED`.
2. **Partial repayment:** The loan stays open with `balanceCents` and `principalCents` reduced; a subsequent full repayment closes it. The committed test suite covers this (`tests/unit/engine/emergency-micro-loan.test.ts`, committed-artifact).
3. **Missed deadline:** `serviceDueTermLoans` sees the due day, tries the operating line, then if cash is still short calls `recordLoanDefaultConsequences` — no crash, no ledger entry, loan retained, `defaultedLoanId` and `term_loan_default_settled:<id>` persisted. `bankruptcyReason` flips to `loan_default`; `get_insolvency_status` reports `insolvent: true`, `reason: 'loan_default'`. Standing and rating both move.
4. **Recovery after default (public surface):** The next `repay_term_loan` call is blocked with `BANKRUPT` because the dispatcher refuses all non-read tools once `bankruptcyReason` is non-null. At the engine level, `repayTermLoan` *can* clear `defaultedLoanId` and restore solvency, but the public agent never reaches it. This is finding EM-09.

### Follow-up: term-loan default state

- `finance.defaultedLoanId` remains in state while the loan is in `termLoans` (invariant at `src/farmbench/engine/state/invariants.ts` lines 1380–1385). After a default, `openEmergencyMicroLoan` still finds the loan and blocks a second draw; `emergencyMicroDistressReason` returns `LOAN_DEFAULT`.
- Repayment of a defaulted loan via the engine clears `defaultedLoanId` and (`clearedDefault: true`) is asserted by a prior committed behavior probe in the debt-spiral audit; current source supports that path (`repayTermLoan` lines 927–997).

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (source-verified) | `repay_term_loan` is the single repayment tool; `get_insolvency_status` is the read-only default view |
| Reachable | Pass (source-verified) | Due-day balance, due date and `repay_term_loan` are disclosed in observation/notices/alerts |
| Executed | Pass (source-verified) | Full repayment posts once, clears the loan, stamps the repaid key; partial repayment works |
| Effective | Pass (source-verified) | Missed deadline books a specific default, rating/reputation hit, `loan_default` reason |
| Observable / recoverable | **Partial** | Observable and non-crashing; public recovery via `repay_term_loan` is blocked by `BANKRUPT` after default (EM-09) |
| Settled / durable | Pass (source-verified) | Repaid id persists; default marker persists; Night continues safely |
| Repeatable / economical | Pass (source-verified) | Second draw works after full repayment (new sequence/id) |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Full repayment closes the loan and stamps a receipt | source-verified | `src/farmbench/engine/finance.ts:901-997` |
| `repay_term_loan` returns `ALREADY_CLOSED` for a repaid id | source-verified | `src/farmbench/tools/registry/finance.ts:725-740` |
| Partial repayment reduces balance and principal | source-verified | `src/farmbench/engine/finance.ts:945-975` |
| Missed due day records a default exactly once | source-verified | `src/farmbench/engine/finance.ts:707-745` |
| Reputation and rating are hit on default | source-verified | `src/farmbench/engine/credit.ts:684-694`; `src/farmbench/engine/reputation.ts:262-274` |
| `bankruptcyReason` returns `loan_default` first | source-verified | `src/farmbench/engine/scoring.ts:1910-1929` |
| Dispatcher blocks mutations after default | source-verified | `src/farmbench/runner/dispatcher.ts:1325-1335`; `src/farmbench/runner/invoke-guards.ts:17-24` |
| Reminders name `repay_term_loan` at 7 and 1 day out | source-verified | `src/farmbench/engine/finance/compliance-night.ts:177-199` |
| Unit tests cover repayment, repayment-after-close, partial, and default receipt (not re-run) | committed-artifact | `tests/unit/engine/emergency-micro-loan.test.ts` |

## Stage verdict

**Partially functional.** Repayment and default are implemented with specific codes, persistence and standing effects. The one material gap is that the advertised recovery tool cannot be called once the default has been booked (EM-09). Runtime not re-probed.

