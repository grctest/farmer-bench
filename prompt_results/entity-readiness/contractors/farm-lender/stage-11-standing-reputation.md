# Stage 11 - Standing and reputation

Verdict: **Partially functional.** The four bands derive from real state, but only RESTRICTED changes terms and a D rating is reported as STABLE.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Four bands defined | `lender.ts#LenderStandingBand:1261` | source-verified |
| Band derives from breaches, package, rating | `lender.ts#lenderStandingBand:1264-1276` | source-verified |
| Only RESTRICTED tightens terms | `lender.ts#LENDER_BAND_TERMS:361-371` (STRONG/STABLE/WATCH all 1.0/0) | source-verified |
| D rating maps to STABLE | `lender.ts:1274` (only A/B -> STRONG, else STABLE) | source-verified |
| Band is shown in status | `finance.ts:1519` (`standingBand: extras.standingBand`) | source-verified |
| Breach/default moves lender reputation | `credit.ts#recordLoanDefaultConsequences` -> `reputation.ts#recordDefaultReputation` | source-verified |
| Reputation moves lending rate | `credit.ts#lenderStandingTermFactor` -> `lending-night.ts:84-86` | source-verified |
| Returned payment moves the rating | `credit.ts#applyReturnedPaymentEvent:808-811` | source-verified |

## Trace

Breaches/package/rating -> `lenderStandingBand` -> `LENDER_BAND_TERMS` in `operatingLineLimit` -> persisted limit/spread. Default -> `recordLoanDefaultConsequences` -> rating band down + lender reputation hit -> `lenderStandingTermFactor` in the Night rate.

## Notes

- The band responds to real events, but the term table is nearly flat (LENDER-05).
- A denial letter is only a status change; it does not itself move the band, while a default does.
