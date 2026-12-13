# Stage 2 - What it actually does versus what it only records

Verdict: **Functional.** Certification changes real sale prices and eligibility, and suspension changes status.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Certified premium is applied to sale price | `registry/markets.ts:842-848` (`pricePerKg = settled.price * (1 + premium/100)`) and the other five sale call sites | source-verified |
| Premium has one engine authority | `certifications.ts#resolveCertificationSale:978-1142` | source-verified |
| Only active, certified applications count | `#activeCertifications:205-228` | source-verified |
| Premium is the best rate, never a sum | `#certificationPremiumPct:234-277` (`Math.max`) | source-verified |
| Records must be complete for the sale premium | `resolveCertificationSale:1054-1069` (`requireRecords: true`) | source-verified |
| Suspension mutates persisted status | `suspendCertification:868-891`; invariant reads status | source-verified |
| Enrollment mutates state and posts a fee | `registry/certification.ts:196-228` | source-verified |
| A label alone pays nothing | `certificationPremiumPct` is only called through the sale resolution (or status read) | source-verified |

## Trace

Enroll -> application persisted -> transition clock -> certified -> sale outlet -> `resolveCertificationSale` -> premium pct -> price -> `sellSpotLot` -> ledger. Audit -> suspension -> premium 0.

## Notes

- The premium is a multiplier on the engine's settled price, not a caller-supplied number.
- Duplicate records can still make an incomplete claim look complete (CERT-01).
