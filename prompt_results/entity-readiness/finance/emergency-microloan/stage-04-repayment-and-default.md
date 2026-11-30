# Stage 4 — Repayment and default — emergency microloan

Verdict: **Functional with a same-day id-reuse edge**. Due-day repayment clears the loan once; an unfunded due date records a remembered default non-destructively. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Ten-day due date from clock | source-verified | `finance.ts:642-650` (`dueDay = clock.day + 10`, year rollover) | present |
| Repayment removes loan once | source-verified | `finance.ts#serviceDueTermLoans:560-605` | present |
| Default remembered | source-verified | `recordLoanDefaultConsequences`, `defaultedLoanId` | present |
| Id reuse after same-day repayment | source-verified | `issueTermLoan` duplicate guard `:389-391` | EM-04 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | Night servicing / `get_lender_status` deadlines |
| Exact schema | `loan_due:<id>` deadline with `enablingTool:'get_lender_status'` |
| Registration / availability | finance domain |
| Handler | services loans whose due date has arrived |
| Engine mutation | repay posts balanced legs and removes loan; default sets marker |
| Scheduler/Night caller | `lending-night.ts:88` (`serviceDueTermLoans`) |
| Persisted state / invariants | `termLoans[]`, `defaultedLoanId` |
| Observation / alert | loan due deadline, default notices |
| Ledger / NAV settlement | repayment posts once; no cash mint on default |
| Exact source symbols | `serviceDueTermLoans`, `issueTermLoan` |
| Evidence class | source-verified |

## Findings raised here
EM-04 (Low, source-verified, open): make the loan id monotonic (dedupe against closed ids) so a second same-day draw after repayment is repeatable rather than a duplicate-id error.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields. Post-remediation context: EM-01 — draw handler calls `credit.ts#emergencyMicroDistressReason` and returns `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'`. Current authoritative symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
