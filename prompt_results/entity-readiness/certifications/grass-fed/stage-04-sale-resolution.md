# Stage 4 — Sale or payment resolution (`grass_fed`)

**Verdict: Partially functional.** Premium resolution is record-gated at all outlets but unreachable in-run; prorated rate.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Resolver | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | record-gated premium, seeded audit |
| All outlets | grep `resolveCertificationSale` | source-verified | 6 callers |
| In-run premium zero | `certifications.ts:176-181,211-215,69-95` | source-verified | `applying` through day 365 → `active=[]` → `premiumPct=0` (CER-11) |
| Livestock outlet | `livestock/registry-livestock-sales.ts:716` | source-verified | resolver called; premium still unreachable in-run |
| Proration | `certifications.ts#certificationPremiumPct:258-263` | source-verified | `10 × min(1, acres/saleUnits)` (CER-02) |

## Complete trace

Sale → resolver → `activeCertifications` excludes `applying` grass_fed → zero premium. Prior-year carryover would enable 10% on eligible outlets, gated by records. No runtime probe.
