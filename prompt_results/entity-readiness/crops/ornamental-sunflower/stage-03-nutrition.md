# Stage 3 — Nutrition: good and bad

**Gate result:** Exposed ✓ (generic fertilizer tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-01, SF-04, SF-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fertilizer products convert to N/P/K applications | `engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId`; `lat.md/crops.md:41` | source-verified | Exposed ✓ |
| Uptake follows a beta curve over thermal time | `engine/nutrient-demand.ts#cumulativeBetaUptake:532`; `engine/crop-nutrients.ts#applyCropNutrientUptake:187` | source-verified | Effective (generic) |
| N fruit-set coupling is limited to `pumpkin`/`dry_bean` | `engine/crop-nutrients.ts#nitrogenFruitSetFactor:87` | source-verified | Effective ✗ (no flower branch) |
| N stress reaches yield for known crops | `engine/yield.ts#nitrogenStressFactor:97`; `agronomy.ts` nutrientQuality channel | source-verified | Effective (generic) |
| Fall/wet-ground N loss and mass balance are live | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified | Effective (generic) |
| Oilseed `sunflower` has a 50 lb/ac N reference that must not silently feed the flower crop | `catalog/data/crops/sunflower.json:nitrogen_reference_lb_ac`; `catalog/economics.ts#nitrogenCostCentsPerAcre:123` | source-verified | Effective ✗ (SF-09) |
| Stem-cut nutrient removal is unimplemented | `crop-completion.ts#applyCropWorkOrderCompletion:2394` | source-verified | Settled ✗ (SF-04) |
| No ornamental N/P/K recommendation or lime requirement is catalogued | `catalog/data/crops/` (15 files) | source-verified | Reachable ✗ (SF-01) |

## Full trace

- **Public tool / action + schema.** `fertilise_field`, `apply_lime`, `order_input` in `tools/registry/field-work.ts` / `tools/registry/inputs.ts`; schemas merged at `tools/input-schema-fallbacks.ts:881`, validated at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `registry.ts:578,714`; requires a catalog-valid stand, which a flower id cannot produce.
- **Handler.** `crop-completion.ts:2394` handles `fertilize`; `crop-nutrients.ts:187` and `nutrient-demand.ts:532` compute uptake; `soil.ts#applyNutrients`/`#applyLime` mutate pools.
- **Engine mutation.** Nutrients persist on `field.soil` and `stand.soilNutrientUptakeKgHa` (`phenology.ts:329-333`); no flower stand to mutate.
- **Scheduler / Night caller.** `agronomy.ts:775`; `tick.ts:26-43`.
- **Persisted state and invariants.** `state/invariants.ts:102` validates pools; no flower values.
- **Observation / alert.** `buildObservation:2280` reports N/water stress for known crops; no flower split-feeding or removal readout.
- **Ledger / NAV settlement.** Fertilizer posts at completion for known crops; no stem cut to debit.
- **Exact symbols.** `fertilizer.ts`; `crop-nutrients.ts:87,187`; `nutrient-demand.ts:532`; `yield.ts:97`; `crop-completion.ts:2394`; `economics.ts:123`.

## Defects

SF-04 (Critical): no stem-cut nutrient debit. SF-09 (High): the oilseed N reference must be explicitly blocked from substituting for an ornamental feed requirement.
