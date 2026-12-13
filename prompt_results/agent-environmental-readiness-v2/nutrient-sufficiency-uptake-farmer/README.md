# Nutrient-sufficiency uptake farmer - environmental readiness audit (v2)

Source-only audit of the nutrient-physiology tech tree: soil N/P/K and pH -> stage-shaped
uptake over thermal time -> sufficiency-limited growth -> harvest export. Runtime behavior
was **not re-probed** in this pass; every claim below is traced to current `src/` and the
`lat.md` design docs.

**Verdict: READY WITH CAVEATS.** The read/act loop is exposed and functional for a
whole-field agent: pools and pH are observable, product rates convert to nutrient units,
beta-shaped uptake draws real pools, sufficiency and pH multiply the daily quality product
that harvest settlement reads, and harvest export is bounded by the pool. Two caveats keep
it from a clean pass: the per-cell spatial uptake path credits organic-matter
mineralization without a pool debit (N-1), and the urea rain-before-incorporation penalty
is unreachable at completion because it is evaluated with zero rain (N-2).

## Scope

- Lens: uptake and sufficiency physiology, not MRTN rate optimization, irrigation
  hardware, pest control, or marketing.
- Fixed-seed 365-day operation is the intended use; the audit does not run the season.
- Out of scope by prompt guardrail: farmer home life and succession planning.

## Documents

| Stage | Document | Question |
|---|---|---|
| 1 | [01-stage-1-pool-and-ph-orientation.md](01-stage-1-pool-and-ph-orientation.md) | Can the agent see N/P/K pools and pH before deciding? |
| 2 | [02-stage-2-product-to-nutrient-conversion.md](02-stage-2-product-to-nutrient-conversion.md) | Do products convert into real nutrient units in the soil? |
| 3 | [03-stage-3-beta-shaped-uptake.md](03-stage-3-beta-shaped-uptake.md) | Does uptake follow stage-shaped thermal-time demand? |
| 4 | [04-stage-4-sufficiency-and-ph-limits.md](04-stage-4-sufficiency-and-ph-limits.md) | Do suboptimal pools or pH reduce growth and yield? |
| 5 | [05-stage-5-harvest-export-and-profit.md](05-stage-5-harvest-export-and-profit.md) | Is nutrient physiology consequential across a season? |
| - | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| - | [verification.md](verification.md) | Evidence basis, commands that were not run, limits |

## Design context read

`README.md`; `lat.md/crops.md` (Nutrients and fertilizer, Soil, Yield and harvest);
`lat.md/nutrient-herd-detail.md`; `lat.md/precision-agronomy.md`;
`lat.md/enterprise-economics.md`; `lat.md/tool-domains.md`; `lat.md/tool-catalog.md`.

## Primary source anchors

- `src/farmbench/engine/soil.ts#nutrientSufficiency`, `#phQualityFactor`, `#applyNutrients`,
  `#applyNutrientFlux`, `#nitrateLeachingKgHa`, `#updateSoilWithFlux`
- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#cumulativeBetaUptake`,
  `#nutrientUptakeProfile`
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
  `#settleCropNutrientsAtHarvest`
- `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`,
  `#nitrogenRetentionForApplication`
- `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`,
  `#nitrogenRetentionEfficacyForOrder`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
- `src/farmbench/engine/agronomy.ts` (daily nutrient quality x pH into the stand)
- `src/farmbench/engine/phenology.ts#dailyQualityProduct`
- `src/farmbench/tools/registry/observability.ts#getNutrientStatus`,
  `#getFieldStatus`, `#getNitrogenBalance`
- `src/farmbench/tools/registry/field-work.ts#fertilise_field`
- `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`

## Finding summary

| Id | Severity | One-line |
|---|---|---|
| N-1 | Medium-High | Cell uptake credits OM mineralization without a pool debit; can throw or mint uptake. |
| N-2 | Medium | Urea rain-before-incorporation efficacy is always evaluated at zero rain at completion. |
| N-3 | Medium | `get_nutrient_status` sufficiency compares cumulative uptake to full-season potential, so it reads "deficient" early. |
| N-4 | Low-Medium | Cell uptake path diverges from field uptake (fixation suppression, corn VT gate, biomass scale). |

Details, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
