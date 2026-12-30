# Verification

Static re-verification on 2026-12-29 against the current `src/`, `tests/` and
`lat.md/` tree. **No runtime probe was run**; no `runtime-probed` claim is made.

## Audit configuration (recorded for a future probe)

- Seed: `lime-audit-2026`
- Ruleset: default run ruleset
- Opening scenario: canonical `F-001` farm, 40 ac, pH 6.5, no lime inventory,
  no owned lime spreader
- Horizon: 365 days / 1,460 phase ticks
- Probe status: **not executed** (no operator authorization)

## Source symbol anchors (prompt §4)

| Anchor | File | Exported | Identifier occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | present | yes | 4 |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | present | yes | 4 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | present | yes | 23 |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | present | yes | 6 |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | present | yes | 5 |
| `src/farmbench/engine/soil.ts#applyNutrients` | present | yes | 19 |
| `src/farmbench/engine/soil.ts#applyLime` | present | yes | 9 |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | present | yes | 13 |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | present | yes | 5 |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | present (re-exported from catalog/varieties.ts) | yes | 13 |
| `src/farmbench/engine/varieties.ts#rankVarieties` | present | yes | 2 |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | present | yes | 9 |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | present | yes | 9 |
| `src/farmbench/engine/tick.ts#runTick` | present | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | yes | 28 |
| `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG` | present | yes | 3 |
| `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING` | present | yes | 2 |

## Additional source files inspected

- `src/farmbench/tools/registry-work-order-lime.ts` (full)
- `src/farmbench/tools/registry-work-orders.ts` (work-order create/activate,
  reservation)
- `src/farmbench/tools/registry-work-order-zones.ts` (bind path)
- `src/farmbench/tools/registry-work-order-activation.ts` (activation binding)
- `src/farmbench/tools/registry/field-work.ts` (`apply_lime` entry)
- `src/farmbench/tools/registry/inputs.ts` (`order_input` handler)
- `src/farmbench/tools/registry/soil-amendments.ts`
- `src/farmbench/tools/registry/observe.ts` (`get_inventory`, `get_soil_report`,
  `get_soil_status`)
- `src/farmbench/tools/registry/observability.ts` (`get_soil_status`,
  `get_nutrient_status`, `get_soil_report`)
- `src/farmbench/tools/registry/observability-variable-rate.ts`
- `src/farmbench/tools/registry/w3-read-tools.ts` (`recommend_lime`)
- `src/farmbench/tools/registry/market-input-quote.ts`,
  `market-input-read.ts`, `markets.ts` (`get_input_market`)
- `src/farmbench/engine/input-market.ts` (full place/deliver path)
- `src/farmbench/engine/soil.ts` (`applyLime`, `phQualityFactor`,
  `acidificationPhDelta`)
- `src/farmbench/engine/crop-operations.ts` (`applyLimeWorkOrder`, tillage
  incorporation)
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`
- `src/farmbench/engine/crop-zone-commit.ts`,
  `spatial-nutrients-spray-health.ts#applyLimeToZones`
- `src/farmbench/engine/soil-grading.ts` (`limeStaleStatus`,
  `limeStalenessYieldFactor`)
- `src/farmbench/engine/soil-variable-rate.ts` (`limeRecommendationTonsPerAcre`)
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts`
- `src/farmbench/engine/scheduler/index.ts`,
  `scheduler/machine-capability.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-foundation.ts`
- `src/farmbench/engine/agronomy.ts`, `phenology.ts`, `nutrient-demand.ts`
- `src/farmbench/tools/tool-codes.ts` (`LIME_AGRONOMIC_WINDOW_CLOSED`)
- `src/farmbench/catalog/data/products/soil_amendment.json`,
  `manifest.json`, `src/farmbench/catalog/data/equipment.json`,
  `src/farmbench/engine/scenario.ts`

## `lat.md` and root documents consulted

All non-test Markdown directly under `lat.md/` was available; the following
were read or targeted for the lime trace:

- `lat.md/crops.md` (lime staleness, soil amendments, `applyLime`)
- `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/finance-night.md`, `lat.md/scoring.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `lat.md/crop-operations.md`, `lat.md/machinery-labor.md`,
  `lat.md/precision-agronomy.md`, `lat.md/error-model.md`
- root `README.md`, `CHANGELOG.md`

## Committed artifacts inspected (not executed)

- `tests/unit/engine/soil-planting-rewards.test.ts` (lime capability and
  incorporation)
- `tests/unit/engine/soil-tillage-nutrients.test.ts` (lime legacy path/stale)
- `tests/unit/final-pest-pressure.test.ts` (incorporated lime full credit)
- `tests/unit/engine/enh-input-market-honesty.test.ts` (spreader gate, stale
  warning, pH ceiling)
- `tests/unit/w3-read-tools.test.ts` (`recommend_lime`)
- `tests/vra-schema.test.ts`, `tests/unit/w4-workorders.test.ts` (VRA lime)
- `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts`
- `tests/unit/final-cross-observation.test.ts` (stale projection + retest)
- `tests/unit/tools/result-code-inventory.test.ts` (registered lime codes)

## Evidence-class ledger

| Claim class | Where used |
|---|---|
| `source-verified` | all stage matrices and findings |
| `committed-artifact` | existing tests listed above, used only to corroborate intent |
| `historical` | prompt "Current implementation notes" (re-checked: L-8 and L-2 closed; L-1/L-3/L-6 remain open) |
| `runtime-probed` | none |

## Summary

- Anchors checked: 19; missing: 0.
- Source files inspected: 30+.
- Runtime probes: 0.
- Key re-verified closures: `LIME_AGRONOMIC_WINDOW_CLOSED` registered; lime
  work-order inventory reservation implemented.
- Key open defects: L-01, L-02, L-03 (High); L-04–L-07 (Medium); L-08–L-11
  (Low).
