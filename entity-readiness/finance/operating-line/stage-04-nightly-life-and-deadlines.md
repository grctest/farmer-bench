# Stage 4 — Nightly life and deadlines (operating line)

Verdict: **partial** — Night accrual/rollover run, but the due/covenant days are absent from observation deadlines. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Night composer runs lending passes | source-verified | `engine/finance-system.ts#createFinanceSystem:89` | pass |
| Interest, term service, disbursements, auto-draw nightly | source-verified | `lending-night.ts#interestAccrualNight:64-102` | pass |
| `OPERATING_LINE_DUE_DAY = 275`, rollover live | source-verified | `engine/lender.ts:23`, `#rolloverOperatingLine:909` | pass |
| Covenant check day 306, uncured default path | source-verified | `lender.ts:77`, `#checkLenderCovenants:781` | pass |
| Missed-deadline path is non-destructive (notice, not crash) | source-verified | `lender.ts:876-906` | pass |
| `get_credit_status`/`buildObservation` disclose next payment day | source-verified | `observe-alerts.ts#namedDeadlines:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** none for the Night pass; agent sees results through `get_lender_status`, `get_upcoming_obligations`, `get_observation`.
- **Registration/availability:** `createFinanceSystem` composes `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight` in hash order; `runTick` (`engine/tick.ts:80-103`) validates after each tick.
- **Handler:** n/a; Night subsystem functions are the handlers.
- **Engine mutation:** `accrueInterest`, `serviceDueTermLoans`, `settleDueCreditDisbursements`, `rolloverOperatingLine`, `applyOverdraftDistress`.
- **Scheduler/Night:** `lending-night.ts` is the caller; `finance/lifecycle-night.ts#financialLifecyclesNight` opens the night.
- **Persisted state/invariants:** `finance.debtCents`, `defaultedLoanId`, `negativeCashDays`, `insolventDays`; invariant hub forbids a dangling `defaultedLoanId`.
- **Observation/alert:** `OVERDRAFT_DISTRESS`, `COVENANT_BREACH`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN` all map to `enablingTool: 'get_lender_status'` (`observe-alerts.ts:2031-2056`); `namedDeadlines` still omits day 275/306 (F-09).
- **Ledger/NAV:** interest and waiver-fee postings; `bankruptcyReason` uses `defaultedLoanId`.
- **Fix refs:** F-09.
