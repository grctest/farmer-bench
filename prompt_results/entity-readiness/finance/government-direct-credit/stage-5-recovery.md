# Stage 5 — Recovery

**Stage verdict: partially functional.**

A caller-forged denial claim cannot create a loan, and a second request while a disbursement is pending is refused. But the duplicate guard is only "pending", not "per product per year" as its message claims, so a second same-product loan is allowed after the first disbursement settles.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_credit` (`finance-credit.ts:156`); `record_credit_denial` (`:704`). |
| Reachable | Any phase `M/A/E` call with a valid product/amount. |
| Executed | Pending guard `finance-credit.ts:191-208` (also wrapped at `registry/finance.ts:288-309`). |
| Effective | `hasPendingCreditDisbursement(state.scheduled, product)` blocks only when a matching scheduled item exists (`credit.ts:886-896`). Once `settleDueCreditDisbursements` removes it (`finance.ts:799-801`), a same-year request is approved again. |
| Observable | `DUPLICATE_CREDIT_REQUEST` with `pendingId`, `pendingDueDay`, `enablingTool:'get_credit_status'` (`finance-credit.ts:197-207`). |
| Settled | Each approved request posts its own term loan; no free cash, but repeated debt at the government rate. |
| Repeatable | Yes — sequentially unbounded within a year. |

## Trace

- Denial forgery: `record_credit_denial` stores `unverified_denial_claim:` and reports `authoritative:false`; `commercialDenialOnRecord` ignores it (`finance-credit.ts:721-740`, `credit.ts:786-792`).
- Duplicate: message says "one pending credit disbursement per product per year" (`finance-credit.ts:202`), but the predicate has no year dimension (`credit.ts:887-896`).
- Persisted state: `scheduled`, `credit_request_seq`.

## Assessment

The pending duplicate is fixed relative to the prompt's GOV-01 note; the residual per-year gap is GOV-02 (Medium).
