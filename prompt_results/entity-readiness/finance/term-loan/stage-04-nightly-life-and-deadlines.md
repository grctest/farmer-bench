# Stage 4 — Nightly life and deadlines (term loan)

Verdict: **pass** — accrual, due-day service, default finalization and covenant checks all run at Night with a non-destructive missed-deadline path. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Night accrues term interest and services due loans | source-verified | `lending-night.ts:86-89` | pass |
| `serviceDueTermLoans` draws line then defaults or repays once | source-verified | `engine/finance.ts:541-619` | pass |
| `COVENANT_CHECK_DAY = 306` → breach/waiver/default notices | source-verified | `lender.ts:77`, `#checkLenderCovenants:781-906` | pass |
| Default sets `finance.defaultedLoanId`, bankruptcy gate | source-verified | `finance.ts:578`, `scoring.ts#bankruptcyReason:1385` | pass |
| Covenant/loan deadlines in observation | source-verified | `observe-alerts.ts#namedDeadlines:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** no mutation tool for the Night pass; `refinance_loan` is the agent-side deadline action.
- **Registration/availability:** `createFinanceSystem` orders `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`.
- **Handler:** `lending-night.ts` functions.
- **Engine mutation:** term loan balance increases with interest; due loans removed on payment; default marker written.
- **Scheduler/Night:** called from `runTick` night phase each of 365 days.
- **Persisted state/invariants:** `assertStateInvariants` requires defaulted loan to remain in `termLoans`.
- **Observation/alert:** `COVENANT_DEFAULT → get_lender_status`; `LIEN_RELEASED`, `OPERATING_LINE_FROZEN` codes mapped; `namedDeadlines` omits day 275/306 (F-09).
- **Ledger/NAV:** balanced term-loan repayment/interest postings; `bankruptcyReason` uses default.
- **Fix refs:** F-09.
