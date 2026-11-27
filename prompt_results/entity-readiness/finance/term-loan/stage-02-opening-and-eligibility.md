# Stage 2 — Opening and eligibility (term loan)

Verdict: **pass** — `request_credit` checks product eligibility, caps amount, schedules once and never posts on rejection. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Product whitelist excludes operating_line/emergency_micro | source-verified | `finance-credit.ts:75-84,129-142` | pass |
| Amount capped by `creditProductCapCents` | source-verified | `finance-credit.ts:199-200` | pass |
| Underwriting via `creditDecision` + ratings/prereqs | source-verified | `finance-credit.ts:225-253` | pass |
| Unique scheduled id from persisted sequence | source-verified | `finance-credit.ts:310-323` | pass |
| Rejection returns `CREDIT_DENIED` with denial marker only | source-verified | `finance-credit.ts:254-287` | pass |
| Guarantee fee charges cash once, `INSUFFICIENT_FUNDS` otherwise | source-verified | `finance-credit.ts:325-358` | pass |

## Full trace

- **Public tool/action + schema:** `request_credit`; generated schema admits `product`, `amountCents`, `collateralId` but not `rating`/`primePct`/`downPaymentPct` (F-01).
- **Registration/availability:** one entry, order 21.6, phase M/A/E.
- **Handler:** `finance-credit.ts#request_credit` — reads applications, filed docs, computes `commercialDenialReason`, `creditDecision`, rate, disbursement day, pending pledge.
- **Engine mutation:** writes a `CREDIT_DISBUSEMENT_KIND` scheduled item + rate key + fee posting; no principal cash moves until Night.
- **Scheduler/Night:** `settleDueCreditDisbursements` issues the loan when due.
- **Persisted state/invariants:** `programsState.funds['credit_request_seq']` gives monotonic ids; `scheduled` id uniqueness via `uniqueId`.
- **Observation/alert:** `request_credit` result reports `loanId`, `rateBps`, `primePct`, `ignoredArgs`, `cappedFromCents`.
- **Ledger/NAV:** guarantee fee to `professional_fees`; principal posted at Night.
- **Fix refs:** F-01.
