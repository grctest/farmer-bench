# Stage 4 — Sale or payment resolution (`organic_transitional`)

**Verdict: Partially functional.** The 9% premium is live and record-gated at every outlet; the rate is prorated by sale units.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Resolver | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | eligible vs record-gated premium; seeded audit; withholding notice |
| All outlets | grep `resolveCertificationSale` | source-verified | 6 callers (crop spot/direct/specialty/logistics/livestock) |
| Records gate | `certifications.ts:960-975,1006` | source-verified | record incomplete → `premiumPct=0` (or lower for a different active claim) |
| Reachable | `certifications.ts:211-215,718-722` | source-verified | `activeCertifications` includes day-1 certified transitional |
| Proration | `certifications.ts#certificationPremiumPct:258-263` | source-verified | `9 × min(1, acres/saleUnits)` (CER-02) |

## Complete trace

Sale → handler → resolver with `saleUnits` → `activeCertifications` includes `organic_transitional` (status certified) → `certificationCoversCrop` check → `certificationRecordsComplete` gate → effective rate → sale price. No runtime probe; rate arithmetic source-derived.
