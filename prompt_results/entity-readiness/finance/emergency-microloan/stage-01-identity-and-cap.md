# Stage 1 — Identity and cap — emergency microloan

Verdict: **Functional**. Cap, prefix and rate are single-sourced in `credit.ts`; the draw clamps the requested amount and issues one unique loan id. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Cap 500,000c single-sourced | source-verified | `credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS:78`, `#emergencyMicroLoanDrawCents:331-336` | present |
| Prefix `EMERG-MICRO-` | source-verified | `credit.ts#EMERGENCY_MICRO_LOAN_PREFIX:113` | present |
| Rate `EMERGENCY_MICRO_PERIOD_PCT = 0.08` | source-verified | `credit.ts:116` | present (EM-02) |
| Unique id via year/day/index | source-verified | `finance.ts#requestEmergencyMicro:626-660` | present (EM-04) |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `request_emergency_micro` |
| Exact schema | `amountCents`/`amount` alias; no caller rate field |
| Registration / availability | finance domain, `phase:'M/A/E'` |
| Handler | validates integer, clamps via `emergencyMicroLoanDrawCents` |
| Engine mutation | `issueTermLoan` appends one loan, posts cash/debt |
| Scheduler/Night caller | `lending-night.ts` accrual |
| Persisted state / invariants | `termLoans[]` id uniqueness |
| Observation / alert | returns loanId, drawnCents, dueDay |
| Ledger / NAV settlement | one balanced cash/term_loan posting |
| Exact source symbols | `emergencyMicroLoanDrawCents`, `requestEmergencyMicro` |
| Evidence class | source-verified |

## Findings raised here
EM-02 (Medium): provisional 8%-per-10-day rate (~292% annualized) — report, do not adjust, per prompt guardrail. EM-04 (Low): id reuse after same-day repayment.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields. Post-remediation context: EM-01 — draw handler calls `credit.ts#emergencyMicroDistressReason` and returns `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'`. Current authoritative symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
