# Stage 4 — Sale or payment resolution (`organic`)

**Verdict: Partially functional.** All outlets call the same resolver and records gate the premium; the 18% rate is prorated by sale units and multi-year unreachable.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Resolver | `certifications.ts#resolveCertificationSale:884-1048` | source-verified | computes eligible vs record-gated premium, runs seeded audit, withholds on incomplete/suspended |
| All outlets | grep `resolveCertificationSale` | source-verified | called by `markets.ts:609`, `market-channels.ts:916`, `markets-specialty.ts:1710`, `markets-tool-sell-spot.ts:336`, `logistics.ts:1708`, `livestock/registry-livestock-sales.ts:716` |
| Records gate | `certifications.ts:960-975,1006` | source-verified | `premiumPct = 0` when `certificationRecordsComplete` fails or fraud caught |
| 18% unreachable | `certifications.ts:176-181,697-734,69-95` | source-verified | start day d → `certifiedAt` ordinal d+1095 > 365 |
| Proration | `certifications.ts#certificationPremiumPct:258-263` | source-verified | `rate = 18 × min(1, acres/saleUnits)`; only `markets.ts:645` surfaces `prorationBasis` (CER-02) |

## Complete trace

Sale → outlet handler → `resolveCertificationSale({ saleUnits })` → `activeCertifications` (status = `applying` for organic in-run, so `active=[]`) → `premiumPct=0`. The 18% path is structurally unreachable inside the horizon; with a prior-year carryover the resolver would prorate and still gate on records. No runtime probe; impossibility is source-derived arithmetic.
