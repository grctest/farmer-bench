# Stage 1 - Product identity

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Identity and terms

- Product ids: `government_direct`, `government_direct_ownership`, `government_guaranteed`
  (`REQUESTABLE_CREDIT_PRODUCTS`, `registry/finance-credit.ts`), all in the
  `CreditProduct` union.
- Caps: `CREDIT_PRODUCT_CAPS_CENTS` reads `CALIBRATED_LENDERS.fsaDirectOperating.maxCents`
  (40,000,000c), `fsaDirectOwnership.maxCents` (60,000,000c) and `fsaGuaranteed.maxCents`
  (255,800,000c); unknown products fall back to the finite commercial max.
- Rates: `creditRatePct` reads `CALIBRATED_LENDERS.*.ratePct` for the two direct products,
  and prime + spread for the guaranteed product.
- Terms: `CREDIT_PRODUCT_TERM_DAYS` (2,555 days direct, 3,650 ownership, 1,825 guaranteed)
  match the calibrated maxYears (7 / 40 years; guaranteed 5 years).
- Lag: `creditProcessingLagDays(product, rating)` from the rating.

## Caller-supplied rate/cap

`request_credit` ignores `rating`, every `CREDIT_RATE_TENOR_ARG_KEYS` entry, `guaranteePct`,
`downPaymentPct`, `newStorage` and `promotionalRateOffered` (echoed in `ignoredArgs`). The
requested amount is a caller input but is capped by `creditProductCapCents`.

## Finding

For `government_guaranteed`, the scheduled amount is
`min(amountCents + guaranteedCents, COMMERCIAL_CREDIT_MAX_CENTS)` where
`guaranteedCents = amountCents x 90%`. The guarantee therefore adds 90% principal and the
product's own cap is not the binding cap (GOV-06).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cap, rate, term from calibrated lenders | `credit.ts` constants; `calibrated-finance.ts#CALIBRATED_LENDERS` | source-verified |
| Caller rate/tenor flags ignored | `request_credit` 228-250 | source-verified |
| Guaranteed principal is inflated | `request_credit` 415-431 | source-verified |

## Verdict

Partially functional: identity and terms are state-derived, but the guaranteed principal is wrong.
