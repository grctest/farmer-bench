# Grass-fed (`grass_fed`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-04-grass-fed.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional** -> **Partially functional** - the certification pipeline is real, and the earlier "unverified" question is now settled: livestock product sales cannot earn the grass-fed premium (GF-F01, confirmed), while non-livestock crop sales can. No runtime re-probe.

Enhancement pass counts: confirmed 0, corrected 1, invalidated 0, new 1.

Catalog: 0 transition years, 10% premium, 1,200c/acre, 1 record, 20% audit, 6 crop ids (corn, oats, barley, sorghum, alfalfa, cover_mix) (`src/farmbench/catalog/data/certifications/certifications.json`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row |
| 2 | Enrolment | Fully functional | `createCertificationApplication` |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium; pasture/grazing evidence recorded via `recordCertificationPractice` |
| 4 | Sale resolution | **Not functional** for livestock products | the sale passes `productId`, not a crop id, and `grass_fed` lists only crops (GF-F01); crop sales still pay the premium |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status and days remaining |
| 7 | Failure modes | Fully functional | specific paths |
| 8 | Profit/invariants | Not established | needs a run |

## Findings

### GF-F01 (Medium -> High, unverified -> confirmed) - Livestock outlet coverage missing

- Where: `src/farmbench/engine/certifications.ts#resolveCertificationSale` (`certificationCoversCrop`, `src/farmbench/engine/certifications.ts:184-191`), called from `src/farmbench/tools/livestock/registry-livestock-sales.ts:800-808`.
- Impact: a grass-fed claim is about grazing livestock, but the cert lists only crop ids; livestock sales pass `cropId: productId` (`registry-livestock-sales.ts:803`, `productId` from the `product` argument at `:434`, e.g. `milk`, `eggs`, `wool`, `meat-chicken`), and no grass-fed crop id (`corn`, `oats`, `barley`, `sorghum`, `alfalfa`, `cover_mix`; `certifications.json:84`) ever matches. The 10% premium is therefore unreachable for grass-fed beef/lamb/milk. The inverse is also live: the premium does pay on plain corn/alfalfa sales, which the claim does not describe, so an enrolled farm can collect 10% on unrelated crop revenue.
- Fix: cover livestock products/species for grass_fed.
- Positive regression: a certified grass-fed animal sale earns 10%.
- Negative regression: grain-finished sale earns nothing.
- Re-verified: `certificationCoversCrop` is a direct `crop_ids.includes(cropId)` (source-verified, `certifications.ts:184-191`); the livestock resolver passes `productId` (`registry-livestock-sales.ts:803`); the catalog row lists six crops (`certifications.json:76-86`). `lat.md/compliance-trade.md:111` states premiums should apply on livestock sales, so the miss is contrary to documented intent.
- Improved fix: do not widen `crop_ids` with product ids ad hoc. Add an explicit coverage domain (for example `product_ids` and/or species) to `CertificationDefinition`, have `certificationCoversCrop` consult the sale's domain, and keep the organic/local definitions unchanged. This is the same shared resolver the welfare-certification report targets, so the fix must be made once there and not independently in each report.

## New findings (enhancement pass)

### NEW-01 - Premium proration treats sale units as acres, collapsing the premium at real volumes (Medium)

- Evidence class: source-verified.
- Where: `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:258-263`); callers `markets-tool-sell-spot.ts:394`, `markets.ts:793`, `logistics.ts:1818`, `market-channels.ts:1088`, `registry-livestock-sales.ts:806`.
- Why: the rate is `premium_pct * min(1, application.acres / saleUnits)`. Every production caller passes a product quantity (bushels, pounds, head) as `saleUnits`, not acres. For 100 enrolled acres selling 18,000 bu the multiplier is 0.0056, so the 10% premium pays 0.056%. `lat.md/compliance-trade.md:111` says premiums prorate against enrolled acres, and the unit test `contractors-certification-auditor.test.ts:313-329` treats `saleUnits: 100` as 100 acres - the production call sites violate that contract.
- Fix: one authority for proration. Either pass acre-equivalents from the callers (from the settlement's harvested acres), or cap the premium quantity by enrolled acres inside the engine using a state-derived yield. Keep `min(1, ...)` so a small sale is never paid more than the published premium.
- Positive regression: 100 enrolled acres selling 18,000 bu pays the full 10%; a 1-acre enrollment selling 18,000 bu pays ~0.1%.
- Negative regression: the no-volume path still pays the full premium, and stacking two certifications still takes the max, not the sum.
- Collision note: the same defect is filed as NEW-01 in the organic and local-csa reports; fix it once in `certificationPremiumPct`.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| GF-F01 | Corrected (Medium -> High; unverified -> confirmed) - `registry-livestock-sales.ts:803` passes `productId`, `certifications.json:76-86` lists crops only |
| NEW-01 | New (Medium) - acres/quantity unit mismatch in premium proration |

Counts: confirmed 0, corrected 1, invalidated 0, new 1. No runtime probe (seed 42 / current ruleset / "standard diversified farm" / 365 days not re-run).

Method: [verification.md](verification.md).
