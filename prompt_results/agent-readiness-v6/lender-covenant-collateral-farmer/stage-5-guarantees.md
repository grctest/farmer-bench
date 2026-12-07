# Stage 5 - Guarantees

`request_credit product=government_guaranteed` versus the what-if guarantee
quote.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `request_credit` accepts `government_guaranteed` (`finance-credit.ts:166-174`); status exposes a guarantee quote. |
| Reachable | pass | Requires eligibility from rating/prerequisites (`creditProductAvailable`, `:292-296`). |
| Executed | pass | Approved requests schedule a disbursement; the Night pass issues the loan. |
| Effective | pass | Guarantee pricing sets fee and rate discount (`src/farmbench/engine/lender.ts#guaranteePricingCents`, `:1206`). |
| Observable/recoverable | pass | Denial returns an `enablingTool` (`finance-credit.ts:738`); pending disbursement is reported (`:191-207`). |
| Settled/durable | pass | Fee and disbursement are persisted; one pending per product per year (`:199-206`). |
| Repeatable/economical | pass | Duplicate request is refused with the pending id and due day. |

## Trace

- Public tool/action and schema: `request_credit {product: 'government_guaranteed', amountCents}`; `get_lender_status {whatIf: true, guaranteePct}`.
- Registration/availability: provider-visible.
- Handler: `request_credit` (`finance-credit.ts:156-565`).
- Engine mutation: scheduled disbursement; loan issued at Night.
- Scheduler/Night caller: `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts:733`).
- Persisted state/invariants: scheduled disbursement, term loan id.
- Observation/alert: credit status, pending due day.
- Ledger/NAV: disbursement cash/debt; guarantee fee posting.
- Source symbol: `src/farmbench/engine/credit.ts#creditDecision` (`:259`), `#creditRateBps` (`:769`); `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`.
- Evidence class: source-verified.

## Notes

The what-if calculator and the live request share `guaranteePricingCents`
(`lender.ts:1206`); the resolved note M-43-3 (guarantee fee preview) matches
current source. The caller `guaranteePct` on `request_credit` is ignored
(`finance-credit.ts:225-232`), so the guarantee share cannot be inflated by
argument.
