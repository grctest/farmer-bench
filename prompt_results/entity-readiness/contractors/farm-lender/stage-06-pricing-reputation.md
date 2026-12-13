# Stage 6 - Pricing and reputation

Verdict: **Functional.** Guarantee pricing is exact integer-cent math and the fee must be paid before the discount is granted.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Guarantee fee 150 bps of the guaranteed portion | `lender.ts#GUARANTEE_FEE_BPS:1279`, `#guaranteePricingCents:1303-1330` | source-verified |
| Guarantee discount 200 bps x coverage | `lender.ts#GUARANTEE_RATE_DISCOUNT_BPS:1282`, `:1323-1328` | source-verified |
| Discount only when the fee posts | `finance-credit.ts:446-486`: fee marker and `postLedgerEntry` before `rateBps = guarantee.effectiveRateBps` (`:427`) | source-verified |
| Fee shortage refuses the request | `finance-credit.ts:452-467` (`INSUFFICIENT_FUNDS`) | source-verified |
| Rate/tenor caller args are ignored | `finance-credit.ts:229-250` (`CREDIT_RATE_TENOR_ARG_KEYS`, `guaranteePct`, `promotionalRateOffered`, ...) echoed as `ignoredArgs` | source-verified |
| Rate is persisted per disbursement and used at issuance | `credit.ts#creditDisbursementRateKey`; `finance.ts:841-847` | source-verified |
| Standing applies to the lending rate | `credit.ts#lenderStandingTermFactor:777-780` used in `lending-night.ts:84-86` | source-verified |
| Reputation terms multiply by up to 10% around neutral 50 | `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` (called by `lenderStandingTermFactor`) | source-verified |

## Trace

`request_credit` -> `creditRateBps` -> optional `guaranteePricingCents` -> fee posted to `professional_fees`/`cash` -> rate stored in `credit_<scheduledId>_rateBps` -> Night `settleDueCreditDisbursements` -> `issueTermLoan(annualInterestBps)` -> `lending-night.ts#interestAccrualNight` applies step-ups and standing to the operating line.

## Notes

- The guarantee fee is charged from cash, not added to the loan, so a cashless farm cannot claim the discount.
- The discount is proportional to coverage, so a partial guarantee gets a partial discount.
