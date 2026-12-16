# Stage 1 — Product identity (government direct credit)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Product registered | `government_direct`, `government_direct_ownership`, `government_guaranteed` are in `CREDIT_PRODUCTS` and `REQUESTABLE_CREDIT_PRODUCTS` | Pass |
| Cap from calibrated lender | `CREDIT_PRODUCT_CAPS_CENTS.government_direct = CALIBRATED_LENDERS.fsaDirectOperating.maxCents` (40,000,000) | Pass |
| Rate from calibrated lender | `creditRatePct('government_direct', …)` = `fsaDirectOperating.ratePct` (5.375) | Pass |
| Term from calibrated lender | `CREDIT_PRODUCT_TERM_DAYS` / `minYears`–`maxYears` in the calibrated set | Pass |
| Caller rate/cap rejected | `request_credit` echoes rate/tenor/rating/guarantee/down-payment keys in `ignoredArgs` and caps the amount itself | Pass |

Trace: `src/farmbench/engine/credit.ts#CREDIT_PRODUCTS`, `#CREDIT_PRODUCT_CAPS_CENTS`, `#creditRatePct`; `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`. No finding.
