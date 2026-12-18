# Stage 9: Interaction with the crop enterprise it serves

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe. The plant-to-stand loop and compaction are fully live; the advertised no-till coulter effect is not.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `plant_field`/planting work order, `configure_machine` options, `get_field_status` stand reads |
| Reachable | PASS | seed, tractor, operator and field bound through activation; options validated at purchase/configure |
| Executed | PASS | `applyFieldOperationCompletion` → `applyCropWorkOrderCompletion` → `applyPlantCompletion` persists a stand |
| Effective | PARTIAL | population, depth, seed quality and compaction change; no-till coulter has no live effect |
| Observable and recoverable | PASS | stand readouts, `PLANTER_UNCALIBRATED`, enabling tools |
| Settled and durable | PASS | stand and field compaction persisted; invariants validate quality/ledger coupling |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `plant_field` (helper `createPlantingWorkOrder`); `configure_machine` with `optionIds` (`no_till_coulter`, `precision_seed_meter`); `get_field_status`/`get_crop_guide` stand reads.
- **Handler / completion chain.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` dispatches plant effects; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `applyPlantCompletion`. A replay of the same order id settles the same effect data (`crop-operations.ts`, lines 98–103 of `lat.md/crop-operations`), so no second stand is minted.
- **Stand creation.** `applyPlantCompletion` calls `createCropStand` with `populationFactor: planterPopulationFactor` (which includes `(1 - seedErrorPct)` from the bound implement's calibration stamp), `targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi`, `seedQuality` (with `unevenEmergencePenaltyPct`), `yieldPotentialPerAcre`, variety and valuation terms (`crop-completion.ts`, lines 1117–1182). The field record is replaced with `cropStand`, `soilCeiling`, `weedSeedbank` and `compaction` (lines 1238–1254). This is a real stand, not a planted-acres counter.
- **Population/quality consequences.** Overdue planter → `populationFactor × 0.88` and quality haircut (stage 4). A factory-fitted `precision_seed_meter` supplies a correctly scoped `${crop.id}_precision_meter` plate and `PRECISION_METER_ESTABLISHMENT_FACTOR` when no caller plate is given (lines 966–984). `zoneStandPlanterParity` is the exported planter-stand parity authority (`crop-zones.ts`, per prompt note).
- **Compaction seam.** `compactionAfterPass` receives `implementWeightKg` resolved from `calibrationSource?.configure?.implementWeightKg ?? plantMachine?.configure?.implementWeightKg`, then the catalog `implement_weight_kg` (4,500 kg for `planter_16row`), then caller/fallback weight (`crop-completion.ts`, lines 1184–1225); the result persists as `field.compaction`. Option weight (250 kg coulter / 40 kg meter) therefore feeds compaction on every acre the 12.2 m swath covers.
- **Options.** `MACHINE_FACTORY_OPTIONS` (machinery.ts, lines 1228–1268) defines both with `requiresCapability: 'plant'`; `factoryOptionCapabilityMismatch`, `resolveFactoryOptions`, `factoryOptionsAdjustments` enforce closed ids/price/weight at buy (machinery.ts registry lines 879–889, 1211–1221) and configure (machinery-configure.ts, lines 449–475). `precision_seed_meter` has a live consumer; **`no_till_coulter` has none** beyond weight/price — grep finds it only in the constant, two descriptions and the UI picker (`PL16-NO-TILL-OPTION`).
- **Scheduler / Night / observation / ledger / invariants.** Work-order completion runs inside the scheduler tick; Night agronomy advances the stand; `buildObservation` projects stand/population; seed expense and compaction persist; `assertStateInvariants` checks crop-stand quality and sensitivities.
- **Exact symbols / evidence.** `crop-operations.ts#applyFieldOperationCompletion`, `crop-completion.ts#applyCropWorkOrderCompletion`, `#applyPlantCompletion`, `#createCropStand`, `machinery.ts#MACHINE_FACTORY_OPTIONS`, `#factoryOptionsAdjustments`, `crop-zones.ts#zoneStandPlanterParity`. **Source-verified.**

## Entity-specific checks

- A plant work order creates a persisted stand with population, depth and field history across the full block the 12.2 m/9 ac/h unit covers — proven by the `createCropStand` call and field write.
- An uncalibrated planter changes the stand through population error and uneven emergence, not just a notice.
- The heavier implement weight feeds compaction on every acre; options add stamped weight.
- `no_till_coulter` is a priced label with no agronomic consequence — the only open gap at this stage.

## Findings

- `PL16-NO-TILL-OPTION` **Medium** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
