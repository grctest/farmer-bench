# Stage 3 — Pricing and settlement math (operating line)

Verdict: **pass** — all price/math inputs come from persisted state; no caller label reaches cash. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `creditDecision` gates applications from stored rating + prerequisites | source-verified | `engine/credit.ts:211-310` | pass |
| Rate = prime + rating spread, integer bps | source-verified | `credit.ts#creditRateBps:625`, `#creditRatePct:183` | pass |
| Night line rate adds persisted spread/step-up | source-verified | `lending-night.ts:69-85` | pass |
| Interest posted in integer cents, 365-day basis | source-verified | `engine/finance.ts#accrueInterest:322-365` | pass |
| Micro draw capped at 500,000¢, flat 8%/10 days | source-verified | `credit.ts:313-332`, `finance.ts:475-540` | pass |
| Repayment clamps to debt and cash, posts once | source-verified | `engine/finance.ts#repayOperatingLine:276-319` | pass |

## Full trace

- **Public tool/action + schema:** `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, `request_credit` (`product:'equipment_term'|...`); generated schemas carry `amountCents` but not `primePct`/`rating`/`consent` (F-01).
- **Registration/availability:** four entries in `financeToolEntries`/`financeCreditToolEntries`, each registered exactly once (grep verified).
- **Handler:** `tools/registry/finance.ts:171-345`, `tools/registry/finance-credit.ts:127-460`; `ignoredArgs` records `primePct`, `rating`, filing flags.
- **Engine mutation:** `borrowOperatingLine`/`repayOperatingLine`/`issueTermLoan`/`accrueInterest`/`accrueEmergencyMicroInterest` in `engine/finance.ts`.
- **Scheduler/Night:** `lending-night.ts#interestAccrualNight:64-102` calls all accrual/settlement helpers in fixed order.
- **Persisted state/invariants:** `programsState.funds` holds `credit_disbursement_rate` keys; `finance.debtCents` mirrors `operating_loan` ledger balance.
- **Observation/alert:** `request_credit` result reports `rateBps`, `primePct`, `ignoredArgs`, `cappedFromCents`.
- **Ledger/NAV:** `interest`/`accrued_interest` and cash/loan postings; NAV counts debt and accrued interest (`scoring.ts:1199-1210`).
- **Fix refs:** F-01, F-03.
