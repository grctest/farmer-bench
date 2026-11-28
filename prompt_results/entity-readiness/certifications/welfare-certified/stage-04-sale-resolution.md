# Stage 4 — Sale or payment resolution (`welfare_certified`)

**Verdict: Partially functional.** Premium resolution is record-gated at every outlet but unreachable in-run; rate is prorated.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Resolver | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | record-gated premium, seeded audit |
| All outlets | grep `resolveCertificationSale` | source-verified | 6 callers |
| In-run premium zero | `certifications.ts:176-181,211-215,69-95` | source-verified | status `applying` through day 365 → `active=[]` → `premiumPct=0` (CER-09) |
| Eligible livestock outlets | `certifications.json:71` crop list; `livestock/registry-livestock-sales.ts:716` | source-verified | resolver covers livestock sales; premium still unreachable in-run |
| Proration | `certifications.ts#certificationPremiumPct:258-263` | source-verified | `8 × min(1, acres/saleUnits)` (CER-02) |

## Complete trace

Sale → resolver → `activeCertifications` excludes `applying` welfare → zero premium. With prior-year carryover the 8% rate would apply on eligible crops/livestock, gated by records. No runtime probe; impossibility source-derived.
