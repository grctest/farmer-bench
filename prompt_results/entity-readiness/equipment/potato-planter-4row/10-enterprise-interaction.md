# Stage 10 — Interaction with the crop and enterprise served

**Verdict: functional in source.**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Stand population | `applyCropWorkOrderCompletion` books `populationFactor × (1 − seedError) × transplant health × frost failure`, multiplied by `typical_final_stand_fraction` (1 for potato), into `yieldPotentialPerAcre` | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Planter error | Read from the planter's persisted `calibrationDays.planter` at completion, never from a caller-supplied stand | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| No stand fraction | Potato's `typical_final_stand_fraction: null` yields `finalStandFraction = 1` | `src/farmbench/catalog/data/crops/potato.json` | source-verified |
| N downstream | `potatoExcessNitrogenGradeFactor` reads soil N against the 200 lb/ac reference (×1.12085 kg/ha) and haircuts at up to 8% above 1.5× | `src/farmbench/engine/crop-quality.ts#potatoExcessNitrogenGradeFactor` | source-verified |
| Blight grade | `potatoBlightQuality = clamp(1 − 0.6 × pressure, 0.4, 1)`; pressure from mild wet canopy, stage weight, and prior potato seasons | `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` | source-verified |
| Cure/holding | `potatoCureOutcome` sets grade, curing days and storability from soil temperature; `potatoHoldingProfile` / cellar rot read persisted state | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | source-verified |
| Persistence across tick | Stand yield potential and quality persist on the field; `createAgronomySystem` advances thermal time and quality per tick to harvest | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Observation | Field view publishes stand population, `explain` yield limiters (`population`, etc.) and `potatoGradeAdvisory`; `buildObservation` includes the field view before commit | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts` | source-verified |

## Trace

- **Planting completion:** `applyCropWorkOrderCompletion` builds the stand from the
  crop catalog, work-order effect data, the bound planter's calibration stamp and
  the seedbed/planting fitness; the stand is persisted on `field.cropStand`.
- **Consequence:** a mistimed or miscalibrated planting lowers `seedQuality` and
  `yieldPotentialPerAcre`, which flows through `harvestedYield` to the graded lot.
- **Downstream:** `potatoBlightQuality`, `potatoExcessNitrogenGradeFactor` and
  `potatoCureOutcome` feed the lot grade and price at harvest/storage via the
  shared sale quote.
- **Observation next tool:** a population shortfall is surfaced in the field
  explain block; a calibration gap via the `PLANTER_UNCALIBRATED` notice with
  `calibrate_equipment`.

## Notes

- A `plant_field` order whose seed inventory is short never completes—the scheduler
  leaves it queued and emits `SEED_INVENTORY_SHORTFALL`, so a stand cannot be
  created without real seed pieces.
- Zone-level planting completion shares the same completion authority; see
  `zoneStandPlanterParity` (F-03, currently uncalled).