# Stage 4 — Disbursement

**Stage verdict: fully functional.**

After the published lag, exactly one cash posting and one term-loan record are created for a scheduled disbursement, under a unique id, and the scheduled item is removed.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_credit` (`finance-credit.ts:156`); Night-internal settlement. |
| Reachable | On approval, a `credit_disbursement` scheduled item is appended (`finance-credit.ts:502-512`). |
| Executed | `settleDueCreditDisbursements` (`engine/finance.ts:733-818`), called from `lending-night.ts:103`. |
| Effective | Matches due year/day; issues `issueTermLoan` with `CREDIT-<product>-<scheduledId>` and stored rate (`finance.ts:746-770`); removes the scheduled item (`finance.ts:799-801`). |
| Observable | `CREDIT_DISBURSED` notice with product, amount, rate and maturity (`finance.ts:802-814`); response gives `scheduledId`, `loanId`, `disbursementDay/Year` (`finance-credit.ts:515-543`). |
| Settled | One balanced cash/term-loan posting per scheduled item (`finance.ts:413-474`). |
| Repeatable | Scheduled item is filtered out, so a second Night cannot pay it again (`finance.ts:799-801`). |

## Trace

- Lag: `creditProcessingLagDays('government_direct', rating)` = 30/45/60 days by rating (`credit.ts:214-217`).
- Horizon guard: if the disbursement falls beyond day 365, the handler returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee (`finance-credit.ts:358-386`).
- Id: monotonic `credit_request_seq` and `uniqueId('CRD-year-day-seq')` (`finance-credit.ts:409-422`).
- Persisted state: scheduled item, funds rate key, pending pledge key.
- Ledger/NAV: cash asset and term-loan liability; NAV includes the debt.

## Assessment

Disbursement is once-only and durable for a scheduled id. The prompt caveat "lag can exceed 365" is stale (GOV-05; the prompt labels it GOV-04).
