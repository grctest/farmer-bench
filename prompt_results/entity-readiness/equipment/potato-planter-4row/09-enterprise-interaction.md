# Stage 9 — Interaction with the crop and enterprise served

**Stage verdict: Fully functional** (source-verified for the whole-field path; see stage 4 for the zoned-path calibration gap).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Planting books seed-piece population, planter error and absence of a final-stand fraction into potato stand state | `engine/crop-completion.ts#applyPlantCompletion` (784–1153): `populationFactor` (950–954), `finalStandFraction = typical_final_stand_fraction ?? 1` (1025–1026), `createCropStand` (1117+) | source-verified | Confirmed for whole-field; zoned path in `crop-zone-commit.ts` (stage 4) |
| 200 lb/ac N need and `potatoBlightQuality` downstream grade consume persisted truth | `catalog/data/crops/potato.json#nitrogen_reference_lb_ac=200`; `crop-quality.ts#potatoBlightQuality` (109) with live caller `agronomy.ts:1758`; `#potatoExcessNitrogenGradeFactor` (121–126, live at 970) | source-verified | Confirmed |
| `buildObservation` reports population, scope validation and the next enabling tool | `observe.ts#FieldObservation` (`populationFactor`, `establishment` block), `observe-alerts.ts#fieldDecisionProjection` (`nitrogenRecommendationLbAc` 3892), `capacityTruthView` (crop-scope governing constraint) | source-verified | Confirmed |
| Mistimed/miscalibrated planting produces a real stand and quality consequence, not a notice | `applyPlantCompletion` applies `plantingFitness`, `lateInsuranceFactor`, `seedErrorPct`, `emergencePenalty`, `soilClassMultiplier`, `seedbedFactor` to `yieldPotentialPerAcre`; committed regressions `#PP4-01`, `#PP4-08`, `#PP4-11` (committed-artifact) | source-verified | Confirmed for whole-field |
| Consequence survives `runTick` into harvest | `agronomy.ts#createAgronomySystem` advances stands; `crop-completion.ts#applyHarvestCompletion` reads stand `yieldPotentialPerAcre`/quality; `scoring.ts` values standing crop | source-verified | Confirmed; no runtime replay performed |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `plant_field` (field-work), `start_work_order`/`activate_work_order`, `get_field_status`, `get_nutrient_status`, `get_crop_guide`, `get_observation`.
- **Registration / availability.** Field-work tools `M/A/E`; reads phase `*`; work-order activation binds the `[potato]`-scoped planter (stage 2).
- **Handler.** `applyPlantCompletion` validates seed data against the catalog 2200 lb/ac rate, resolves seed-lot/variety/soil/calendar/history truth, applies the planter error to population and quality, and creates a stand with `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, `plantingFitness`, `targetPlantsPerAcre`. Zonal commits build per-zone stands from `effectData` (see stage 4 finding).
- **Engine mutation.** `field.cropStand` (or `field.zones[].cropStand`) persisted; `field.plantBackUntilDay/Year`, `establishmentBonusPct`, `plowRequiredNext` history stamps; no final-stand fraction for potato.
- **Scheduler/Night caller.** `runScheduler` consumes seed and posts expense at first bind (stage 5); `applyCropWorkOrderCompletion` at completion (or `applyZoneDECommit` on zoned fields); `createAgronomySystem` advances GDD/quality each tick.
- **Persisted state / invariants.** Stand fields above; field history bounded to four seasons; invariants check finite stand values and field references.
- **Observation/alert.** `FieldObservation` population/quality/field-decision projection; `PLANTER_UNCALIBRATED` notice (with the stage-4 caveat); planting-window deadlines with `enablingTool: plant_field` (`work-order-planning.ts#plantingWindowDeadlines`).
- **Ledger/NAV settlement.** Seed cost posted once at bind; growing crop valued from `yieldPotentialPerAcre × cumulativeQuality` (`crop-valuation.ts#growingCropValueCents`); harvest grade from `potatoBlightQuality`/`potatoCureOutcome`.
- **Exact symbols.** `crop-completion.ts#applyPlantCompletion`, `#applyCropWorkOrderCompletion`; `crop-zone-commit.ts#applyZoneDECommit`; `crop-quality.ts#potatoBlightQuality`, `#potatoExcessNitrogenGradeFactor`; `agronomy.ts#createAgronomySystem`; `observe.ts#FieldObservation`.

## Best/worst

- **Best:** calibrated planter, 2200 lb/ac seed, correct soil temperature and window → full population/quality, 200 lb/ac N visible, no blight pressure penalty.
- **Worst:** late/miscalibrated planting → lower `plantingFitness`/`yieldPotentialPerAcre`, thinned stand, 0.7 final-planting void factor, and excess-N grade haircut above 1.5× the reference.

Back to [index](README.md).
