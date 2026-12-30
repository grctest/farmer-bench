# Stage 5 — Guarantees and government-guaranteed credit

**Stage verdict:** Fully functional for the source-verifiable guarantee loop. The what-if calculator is a quote, while `request_credit` product `government_guaranteed` is a live credit path that prices the guarantee, posts the fee, and schedules a term loan with the discounted rate. The audit did not run a fixed-seed probe, so the final wording is source-verified technical support rather than runtime-proven execution.

## Guarantee matrix

| Element | Source and schema | Caller / effect | Persistence and settlement | Evidence |
| --- | --- | --- | --- | --- |
| Guarantee quote | `src/farmbench/tools/registry/finance.ts#get_lender_status`; `whatIf: true` plus `guaranteePct`, `guaranteedAmountCents`, `baseRateBps` | Calls `src/farmbench/engine/lender.ts#lenderReadoutExtras`, which calls `guaranteePricingCents` | No state write; returns `guarantee` quote with `guaranteedCents`, `feeCents`, and `effectiveRateBps` | source-verified |
| Guarantee mathematics | `src/farmbench/engine/lender.ts#guaranteePricingCents` | `guaranteedCents = round(amount × guaranteePct)`; fee = 150 bps × guaranteed principal; rate = base rate − 200 bps × guaranteePct, floored at 0 | Pure calculation; caller inputs are guarded (`guaranteePct` in `(0, 1]`) | source-verified |
| Live application | `src/farmbench/tools/registry/finance-credit.ts#request_credit` with `product: 'government_guaranteed'` | Reads the fixed calibrated `CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct` (90%) and base rate from `creditRateBps`; attempts to reserve a term principal after underwriting | On approval: posts down payment if any (zero for guaranteed), posts the guarantee fee to `professional_fees`/cash once per scheduled id, stores `credit_<scheduledId>_rateBps`, and schedules a `credit_disbursement` | source-verified |
| Rate and fee persistence | `src/farmbench/tools/registry/finance-credit.ts#request_credit`; `src/farmbench/tools/registry/finance-credit.ts#creditDisbursementRateKey`; `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | The approved annual rate is read from `programsState.funds` at disbursement | The term loan is issued at the discounted annual rate; the fee is a once-per-request posting | source-verified |
| Cap and downside | `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_CAPS_CENTS`; `CALIBRATED_LENDERS` | Guarantee approval is bounded by the FSA guaranteed cap (255,800,000c) and the commercial cap | A larger request is capped and the response reports `cappedFromCents` | source-verified |
| Caller isolation | `src/farmbench/tools/registry/finance-credit.ts#request_credit` | Caller `guaranteePct` and rate fields are added to `ignoredArgs`; the live guarantee share comes from catalog state | No caller-controlled fee or guarantee percentage enters the live ledger | source-verified |

## Quote versus credit mechanism

- `get_lender_status` with `whatIf: true` and `guaranteePct` is **quote-only**. It returns the pricing object and changes neither `finance` nor `programsState`. The caller must also supply `guaranteedAmountCents` and a base rate to get a non-zero quote; otherwise `guaranteePricingCents` sees zero principal or zero base rate and returns a zero/limited quote. This is an input-shape friction, not a cash-mint path.
- `request_credit` with `product: 'government_guaranteed'` is the **live** mechanism. It does not use the caller's `guaranteePct`; it uses the calibrated 90% federal guarantee and posts the 150-bps fee to `professional_fees`/cash before scheduling the credit disbursement. The rate discount is applied through the stored approved rate, and the later Night pass (`settleDueCreditDisbursements`) issues the term loan at that rate.
- The fee is not double-posted on retry: the request-year key blocks a second approved request for the same product in the same year, and the fee marker is included in the application state.

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | `request_credit` and `get_lender_status` are exposed; `guaranteePct` is present in the generated schema (verified by static registry import). |
| Reachable | Pass | The product is in `REQUESTABLE_CREDIT_PRODUCTS`; no rating-B gate or commercial-denial gate applies to `government_guaranteed`. |
| Executed | Pass | The tool calls the real underwriting, fee posting, and scheduling handler; the Night pass calls `settleDueCreditDisbursements`. |
| Effective | Pass | The guarantee changes the fee, rate, scheduled amount, and term loan; the quote does not mutate state. |
| Observable and recoverable | Pass | Fee, rate, cap, and scheduled id are returned; rejected attempts return specific reasons and enabling tools. |
| Settled and durable | Pass | The fee posts to the ledger, the rate is persisted, and the scheduled disbursement is converted to a term loan once. |
| Repeatable and economical | Pass with caveat | Source shows one scheduled disbursement per product and year; no runtime probe confirms full-season profitability. |

## Evidence class

All claims in this file are **source-verified**. The static schema-key inspection was a source/registry read, not a fixed-seed public-dispatcher probe.
