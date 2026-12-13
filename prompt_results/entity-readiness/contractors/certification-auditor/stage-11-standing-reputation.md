# Stage 11 - Standing and reputation

Verdict: **Functional, standing-neutral beyond the premium.** No reputation band is read or written by the certification path.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Certification pays through price, not standing | `resolveCertificationSale` returns `premiumPct`; sale applies it to price | source-verified |
| No reputation read in the premium authority | `certifications.ts` imports no reputation module | source-verified |
| No buyer band overrides a certified price | `certificationPremiumPct` reads only definitions and application status | source-verified |
| Suspension visibly affects the channel | suspended application is inactive, so premium is 0 and the withheld notice is emitted | source-verified |
| Any claimed standing effect would need a live caller | no `record*Reputation` call in the certification path | source-verified |

## Trace

Status -> active list -> premium -> price. No reputation state is touched.

## Notes

- Standing-neutral is explicit and honest; the only economic consequence is the premium and the audit fine.
- The prompt asks for this flag; it is recorded as neutral, not as a defect.
