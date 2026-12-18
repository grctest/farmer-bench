# Stage 2 — Seed populations and planting rates

**Result: partially functional.** Both flower crops resolve a real population
row and distinct catalog varieties exist, but the flower population band never
sets the persisted stand target (FLW-02, High).

Gates: **E pass, R pass, X pass, F partial, O pass, S partial, P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `seedRateSeedsPerAcre` returns 45,000 seeds/ac for `cut_flowers` and 18,000 for `sunflower_flowers` (both catalog rates are `seeds/ac`, so no count metadata needed) | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` (203–221); `catalog/data/crops/cut_flowers.json#planting.seed_rates`, `sunflower_flowers.json` | source-verified |
| Population bands: cut flowers 30,000–80,000 seeds/ac (planted basis); ornamental sunflower 12,000–35,000; both rates accepted | `src/farmbench/catalog/seed-populations.ts#SEED_POPULATION_BANDS` (168–177), `#seedPopulationBandFor` (224), `#seedPopulationForCrop` (229–265) | source-verified |
| Final-stand figures are 36,900 (45,000 × 0.82) and 15,480 (18,000 × 0.86) plants/ac — computed but not persisted for flowers | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (253–260); crop JSON `typical_final_stand_fraction` | source-verified |
| Population acceptance is asserted when each crop loads, so an unplantable rate fails at `createRun` | `src/farmbench/catalog/crops.ts#parseCropCatalog` → `assertSeedPopulations` (`seed-populations.ts#assertSeedPopulations`, 268–282) | source-verified |
| A "seeds per unit / plug tray" figure is published only in prose notes (8c/seed, 12c/seed, 45c/cell × 50 cells, 60c/cell × 50 cells), not as a structured seeds-per-tray catalog field | `catalog/data/products/seed.json#notes` (255, 271, 287, 303); no `seedsPerTray` key in `ProductCatalogSchema` (`catalog/products.ts`) | source-verified |
| Four distinct flower varieties exist in catalog data (`cut_flowers_mixed_early/full`, `sunflower_flowers_ornamental_early/tall`) and are orderable via `order_input` variety path | `catalog/data/varieties/varieties.json` (95–127); `tools/registry/inputs.ts#inputsToolEntries` variety branch (193–263); `catalog/varieties.ts#seedProductIdForVariety` | source-verified |
| `rankVarietiesCanonical` merges engine + catalog, so agent-facing ranking exposes the flower varieties when a catalog is supplied | `engine/varieties.ts#rankVarietiesCanonical` (279+), `#rankCatalogVarieties` (`catalog/varieties.ts`); callers in `registry-work-order-planting.ts#plant...` and `registry/observe.ts` pass catalog | source-verified |
| Bare `varietiesForCrop`/`rankVarieties` have no flower rows; `get_crop_guide` and strip-trials use the bare path and show none | `engine/varieties.ts#VARIETIES` (no flower rows), `#varietiesForCrop` (190), `#rankVarieties` (198); `tools/registry/observability.ts` (1808), `engine/strip-trials.ts` (446) | source-verified |
| `createCropStand` only stamps `emergedPlantsPerAcre`/`targetPlantsPerAcre` from its `targetPlantsPerAcre` input; it does not derive a band itself | `engine/phenology.ts#createCropStand` (442–499, especially 480–487) | source-verified |
| `applyPlantCompletion` derives a persisted target from `seedPopulationForCrop(...).finalStandSeedsPerAcre` **only for canola**; for flowers the target is absent unless the caller supplied one | `engine/crop-completion.ts#applyPlantCompletion` (1045–1050, 1117–1138) | source-verified |
| The planting tool's `targetPopulationPerAcre` is caller-supplied; the band is used only for a plausibility check and a warning, not as the default | `tools/registry-work-order-planting.ts` (1013–1058, 1096–1105, 1409) | source-verified |
| `get_seed_population_guide` publishes the planted/final-stand band for both flower crops | `tools/registry/w3-read-tools.ts#seedPopulationGuideTool` (349–385, 101–102) | source-verified |

## Complete trace

- **Public tool/action and schema.** `get_seed_population_guide` (read-only, `observability` domain) exposes `seedPopulationForCrop`/`seedPopulationBandFor`. Planting accepts optional `targetPopulationPerAcre`/`targetPopulation`/`target_population` (`input-schema-fallbacks.ts` records the keys); the band is a validation guardrail.
- **Registration and availability.** `w3ReadToolEntries` spreads the guide into `observability` (phase `*`). Planting is registered in `registry-work-order-planting.ts`, phase `M/A`, bound by machine/operator capacity.
- **Handler → engine mutation.** `createPlantingWorkOrder` computes `populationFactor` from actual `seedUnits`/seed rate via `seedPopulationOutcome`, stores `targetPopulationPerAcre` (caller value only) and `populationFactor` in `WorkOrderEffectData`. `applyPlantCompletion` calls `createCropStand` with `populationFactor` and passes a `targetPlantsPerAcre` only from `effectData.targetPopulationPerAcre` or canola's band.
- **Scheduler/Night caller.** `applyCropWorkOrderCompletion`/`applyPlantCompletion` settle the work order; `createAgronomySystem` advances the stand each tick and the replant trigger reads `targetPlantsPerAcre` (`crops.md#Planting timing and weather losses`).
- **Persisted state and invariants.** The stand persists `populationFactor`, `emergedPlantsPerAcre`, optional `targetPlantsPerAcre`, `yieldPotentialPerAcre`. For flowers the band-derived target is missing; the band is advertised but has no live settlement caller at stand creation.
- **Observation/alert.** `get_seed_population_guide` discloses the band; `get_crop_guide` shows no flower varieties (FLW-06); replant advice has no persisted flower target to compare against.
- **Ledger/NAV settlement.** Population affects yield potential through `yieldPopulationFactor = planterPopulationFactor × finalStandFraction` (`crop-completion.ts#applyPlantCompletion` 1025–1026), so the final-stand fraction does price yield — but the persisted stand target itself is not set from the catalog band.
- **Exact source symbols.** As in the evidence matrix.

## Arithmetic (source-derived)

| Crop | Rate (seeds/ac) | Band | Accepted? | Final stand (plants/ac) | Seed cost/ac (8c/12c per seed) |
|---|---|---|---|---|---|
| `cut_flowers` | 45,000 | 30,000–80,000 | yes | 36,900 | 360,000c ($3,600) |
| `sunflower_flowers` | 18,000 | 12,000–35,000 | yes | 15,480 | 216,000c ($2,160) |

## Findings

- **FLW-02 (High).** The flower population band never reaches the persisted
  stand target; only canola gets `seedPopulationForCrop(...).finalStandSeedsPerAcre`
  at `createCropStand`. Exact fix and regressions: `findings-and-fixes.md#FLW-02`.
- **FLW-06 (Low).** Bare `varietiesForCrop`/`rankVarieties` have no flower rows,
  so `get_crop_guide` and strip-trials omit the four catalog flower varieties
  even though `rankVarietiesCanonical` and `order_input` expose them. Exact fix
  and regressions: `findings-and-fixes.md#FLW-06`.
