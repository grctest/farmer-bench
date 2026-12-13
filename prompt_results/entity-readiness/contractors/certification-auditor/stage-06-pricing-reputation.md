# Stage 6 - Pricing and reputation

Verdict: **Partially functional.** Premium percentages and per-acre costs come from the catalog and cannot be caller-supplied, but local_csa pricing is unreachable at most outlets.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Premium percentages are catalog values (18/9/8/10/12/6) | `certifications.json`; `certificationPremiumPct` reads `definition.premium_pct` | source-verified |
| Premium cannot be caller-supplied | `apply_certification` ignores no premium arg because none exists; sale resolution takes no premium arg | source-verified |
| Per-acre costs debit once at enrollment | 3000/1500/1500/1200/800/1000 x acres, `registry/certification.ts:196-212` | source-verified |
| Audit probabilities are catalog values and shape the draw | `auditProbabilityPct` -> `certificationAuditFires:587` | source-verified |
| Buyer/standing reputation cannot override the certified price | `certificationPremiumPct` reads no reputation; sale price uses `settled.priceCents` then the premium | source-verified |
| Premium prorates against enrolled acres when sale units are supplied | `certificationPremiumPct:269-273` | source-verified |
| local_csa requires an outlet flag | `:254-262`; `certificationOutletMatches:523-530` | source-verified |
| Only one sale path forwards that flag | `market-channels.ts:1185` vs the other five call sites | source-verified |

## Trace

Enrollment fee -> `marketing` expense. Sale -> `settled.priceCents` -> `(1 + premiumPct/100)` -> `sellSpotLot` -> cash.

## Notes

- Premium is applied as a percentage uplift, capped by acreage proration, never summed across programs.
- The confidence of the catalog terms is `estimate`/`low` (provenance in the catalog), which is a calibration caveat, not a defect.
