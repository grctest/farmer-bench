# 6. Pricing and reputation

**Stage verdict: PARTIAL (source-verified) — premium percentages and per-acre costs are engine-owned and applied once; the livestock volume cap contradicts its published basis, and standing cannot override the certified rate.**

The published premiums (18/9/8/10/12/6) come from the catalog definitions and are applied by `resolveCertificationSale`; no tool argument can supply a percentage. The per-acre fees (3000/1500/1500/1200/800/1000) debit exactly once at enrolment and again only on reinstatement.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Premium application | `resolveCertificationSale` returns `premiumPct`; each sale path multiplies its settled per-unit price by `(1 + pct/100)` once, then posts revenue | `certifications.ts#resolveCertificationSale`; 7 sale call sites | source-verified |
| Caller control | No sale input schema or handler accepts a certification percentage; only `resolveCertificationSale`'s internal `outletCertification` (from catalog) affects the outlet gate | `certificationPremiumPct`; sale handlers | source-verified |
| Per-acre cost | `createCertificationApplication` rounds `fee_cents_per_acre × acres` into integer cents; `apply_certification` posts a single `marketing`/`cash` ledger entry; `reinstate_certification` posts the same fee again only for a suspended claim | `certifications.ts#createCertificationApplication`, `#certificationReinstatementFeeCents`; `registry/certification.ts`; `registry/compliance.ts` | source-verified |
| Audit risk | `certificationAuditFires` probability (25/35/20/20/10/15) is seed-derived per application-year; a fired draw on an incomplete claim suspends and fines 50,000¢ | `certifications.ts#certificationAuditFires` | source-verified |
| No premium stacking | `certificationPremiumPct` takes the highest active rate, not the sum | `certifications.ts:275-335` | source-verified |
| Cumulative cap | Crop premiums bounded by a persisted `cert_premium_units:<appId>:<year>` ledger at 200 units/acre/year | `certifications.ts#CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`, `#resolveCertificationSale` | source-verified |
| Livestock cap inconsistency | `prorationBasis` says "not volume-capped" for livestock products, but the cap block runs for `sell_product` (`saleUnits` supplied) | `certifications.ts` lines 1181–1190, 1294–1315 | source-verified → CA-05 |
| Standing cannot override | Direct-channel buyer standing scales the channel base price before the certification percentage; the certification percentage itself is not scaled or overridden by standing/reputation | `market-channels.ts`; `certifications.ts#resolveCertificationSale` | source-verified |
| Outlet gating | `local_csa` pays only where the channel declares `requires_certification: "local_csa"` (`food_hub` in the current catalog); welfare/grass-fed premiums require a processor outlet | `certifications.ts#certificationOutletMatches`; `markets.json` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | Premium reported per sale and in `get_certifications` |
| Reachable | PASS | source-verified | Requires a certified claim with records |
| Executed | PASS (source-read) | source-verified | One multiplication per sale |
| Effective | PARTIAL | source-verified | Crop premiums correct; livestock cap contradicts the published basis (CA-05) |
| Observable | PARTIAL | source-verified | Returns `premiumPct` + `prorationBasis`; the basis is wrong for livestock |
| Settled/durable | PASS | source-verified | Fee and premium post once through the ledger |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
