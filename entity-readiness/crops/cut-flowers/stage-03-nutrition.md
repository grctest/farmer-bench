# Stage 3 — Nutrition: good and bad across four cuts

**Gate result:** Exposed ✓ (generic fertilizer tools) · Reachable ✗ · Executed ✗ (for flowers) · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-01, CF-04).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fertilizer products convert to N/P/K applications | `engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId`; `lat.md/crops.md:41` | source-verified | Exposed ✓ |
| Uptake is spread over thermal time by a beta curve | `engine/nutrient-demand.ts#cumulativeBetaUptake:532`, `#betaUptakePeak`; `engine/crop-nutrients.ts#applyCropNutrientUptake:187` | source-verified | Effective (generic) |
| Live crop nutrient settlement reads stand GDD progress | `engine/crop-nutrients.ts:201-202,236` (`stand.gddAccrued / stand.gddTarget`) | source-verified | Effective (generic) |
| N fruit-set/quality coupling exists only for `pumpkin`/`dry_bean` | `engine/crop-nutrients.ts#nitrogenFruitSetFactor:87` | source-verified | Effective ✗ (no flower branch) |
| N stress reaches yield via `nitrogenStressFactor` | `engine/yield.ts#nitrogenStressFactor:97`; `engine/agronomy.ts` nutrientQuality channel | source-verified | Effective (generic) |
| Wet-ground N loss and mass balance are live soil physics | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `lat.md/crops.md:11` | source-verified | Effective (generic) |
| Per-cut nutrient export debit has no flower implementation | `crop-completion.ts#applyCropWorkOrderCompletion:2394` (perennial/alfalfa branch only) | source-verified | **Settled ✗** (CF-04) |
| No `cut_flowers` N/P/K recommendation, lime requirement or reference row | `catalog/data/crops/` (15 files); `catalog/economics.ts#nitrogenCostCentsPerAcre:123` returns 0 when reference is null | source-verified | Reachable ✗ (CF-01) |

## Full trace

- **Public tool / action + schema.** `fertilise_field` and `apply_lime` (field_work domain) in `tools/registry/field-work.ts`; inputs purchased through `tools/registry/inputs.ts#inputsToolEntries`. Schemas are generated closed fallbacks merged by `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881` and validated at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `tools/registry.ts#TOOL_REGISTRY:578`; availability requires a field/stand whose `cropId` passes catalog validation — no flower id passes.
- **Handler.** `crop-completion.ts#applyCropWorkOrderCompletion:2394` handles `fertilize`/`plant`/`harvest` completions; `engine/crop-nutrients.ts#applyCropNutrientUptake:187` and `engine/nutrient-demand.ts#cumulativeBetaUptake:532` compute uptake; `engine/soil.ts#applyNutrients`/`#applyLime` mutate pools.
- **Engine mutation.** Nutrients persist on `field.soil` and `field.cropStand.soilNutrientUptakeKgHa` (initialized in `phenology.ts#createCropStand:329-333`). A flower stand is never created, so nothing persists.
- **Scheduler / Night caller.** `agronomy.ts#createAgronomySystem:775` night pass and `crop-nutrients.ts` settlement; no flower stand reaches them.
- **Persisted state and invariants.** `assertStateInvariants:102` validates nutrient pools and stand uptake; no flower values exist to validate.
- **Observation / alert.** `buildObservation:2280` and `get_field_status` disclose water/nitrogen stress for existing crops; no split-feeding or per-cut removal readout for flowers.
- **Ledger / NAV settlement.** Fertilizer expense posts at work-order completion; there is no flower cut to debit removal four times.
- **Exact symbols.** `fertilizer.ts#fertilizerNutrientApplication`; `crop-nutrients.ts:87,187,201`; `nutrient-demand.ts:532`; `yield.ts:97`; `crop-completion.ts:2394`; `phenology.ts:329`.

## Defects

CF-04 (Critical): no per-cut nutrient removal; a flower enterprise cannot be fed and harvested four times. CF-01 (Critical): no crop row means no N recommendation and a null/`0` nitrogen cost.
