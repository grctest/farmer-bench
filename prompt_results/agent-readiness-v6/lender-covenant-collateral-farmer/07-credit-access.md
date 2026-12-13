# Stage 7 - Credit access

**Verdict: Partially functional. Applications, disbursements, loans, interest and NAV mechanics are wired; the guarantee principal inflation (LEND-02) and the permanent new-debt marker (LEND-01) distort access.**

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `request_credit`, `borrow_operating_line`, `request_emergency_micro` | `finance-credit.ts:180`, `finance.ts:358`, `finance.ts:517` | source-verified |
| Executed | scheduled disbursement | `settleDueCreditDisbursements` (`finance.ts:820-905`) called `lending-night.ts:87` | source-verified |
| Effective | term loan issued once per scheduled id | `issueTermLoan` (`finance.ts:851-857`), item removed (`:886-888`) | source-verified |
| Effective | rate from stored approved rate | `creditDisbursementRateKey` (`finance.ts:840-847`) | source-verified |
| Effective | interest accrual | `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest` (`lending-night.ts:82-84`) | source-verified |
| Effective | operating line covers negative cash | `lending-night.ts:88-105` | source-verified |
| Effective | line rate includes step-up and package spread | `lending-night.ts:68-79` | source-verified |
| Effective | lender consent condition | `finance.ts:410-455` | source-verified |
| Settled | cash/debt once | `issueTermLoan`, `borrowOperatingLine` | source-verified |
| Observable | `get_credit_status` | `finance.ts:1141` | source-verified |
| Durable | NAV and invariants | `computeNav`, `assertNavBreakdownReconciles` (`scoring.ts`), `assertStateInvariants` | source-verified (existence) |
| Reconcile | clean/breached/denied seasons | not measured | not re-probed |
| Runtime | seed-42 credit season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Disbursement posts once and issues a real term loan | `settleDueCreditDisbursements` (`finance.ts:820-905`) | source-verified |
| Caller cannot set the rate | `rating`/rate keys echoed as ignored (`finance-credit.ts:245-260`) | source-verified |
| Pending disbursement is capped per product per year | `DUPLICATE_CREDIT_REQUEST` (`:200-230`) | source-verified |
| Government guarantee disburses more than requested | `amountCents + guaranteedCents` (`:425-428`) | source-verified |
| Unconsented draw permanently feeds a covenant | marker read forever (`lender.ts:1050`) | source-verified |
| Profit for this persona is unestablished | no run | not re-probed |

## Gaps

- Economic result: **not verifiable**. No clean, breached or denied-credit season was run, and the two High findings mean a measured season would not reflect the documented covenant intent.
- Neither seed 1 profitability nor generic reference profitability would establish this persona's viability.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
