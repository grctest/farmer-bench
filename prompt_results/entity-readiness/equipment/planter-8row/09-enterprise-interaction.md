# Stage 9 — Interaction with the crop enterprise it serves (`planter_8row`)

**Stage verdict: Partially functional.** (Whole-field plant-to-stand loop real; default zoned path skips calibration/precision-meter/compaction consequences.)

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `plant_field`, `activate_work_order`, `get_field_status`, `establishmentBlockFor` (via `w3-read-tools`), `get_machinery_status`. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/w3-read-tools.ts#establishmentBlockFor` | source-verified |
| Reachable | Booking validates crop/variety/population, seed lot, field, machine and operator; capacity derived from the bound implement catalog row (5 ac/h). | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/tools/registry-work-orders.ts:696–707` | source-verified |
| Executed | Scheduler consumes seed once, advances the order, and at completion calls `applyCropWorkOrderCompletion` for whole-field plant → `applyPlantCompletion` (stand creation); for zoned fields it calls `applyZoneDECommit` per zone instead. | `src/farmbench/engine/scheduler/index.ts:1441–1505, 2644–2706`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:1816–1827` | source-verified |
| Effective — whole field | `applyPlantCompletion` creates `CropStand` with persisted `populationFactor`, `targetPlantsPerAcre`, `planterDepthIn`, `seedQuality`, `yieldPotentialPerAcre` and valuation terms; applies planter seed error/uneven emergence, precision-meter establishment factor, down-force/plate/seedbed effects, and `compactionAfterPass` with stamped or catalog implement weight (2,800 kg floor) onto the field. Field history and seed-lot stamps persist. | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion:906–1286`; `src/farmbench/engine/crop-operations.ts#compactionAfterPass`, `#machinePhysicsForOrder`; `src/farmbench/engine/phenology.ts#createCropStand` (call site) | source-verified |
| **Effective — zoned (default)** | `applyZoneDECommit` plant case builds zone stands from `effectData.populationFactor`/`seedQuality` with `finalStandFraction`, and calls `plantZone`/`replantZone`; it reads no planter calibration stamp, applies no precision-meter factor and no compaction. `applyFieldOperationCompletion` is a no-op for `plant`. | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:780–1004`; `src/farmbench/engine/crop-zones.ts#plantZone`, `#zoneStandPlanterParity` (no live caller); `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1656–1665` | source-verified |
| Options | `no_till_coulter` (250 kg / 45,000¢) and `precision_seed_meter` (40 kg / 85,000¢) are `plant`-capability factory options; precision meter supplies a correctly scoped plate and `PRECISION_METER_ESTABLISHMENT_FACTOR` in `applyPlantCompletion`; both add stamped weight to compaction. | `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS:1228–1242`; `src/farmbench/engine/crop-completion.ts:966–984, 1183–1224`; `src/farmbench/tools/registry/machinery.ts#buy_machine:1211–1222` | source-verified |
| Observable | Stand population, depth, seed quality and field compaction are readable through `get_field_status`/`get_observation`; the overdue notice still names the penalty. | `src/farmbench/engine/observe.ts#FieldObservation`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:1313–1326` | source-verified |
| Settled | Stand and compaction writes are state mutations (no direct cash); seed expense posts once; yield/NAV downstream read the persisted stand (`growingCropValueCents`, scoring crops bucket). | `src/farmbench/engine/scheduler/index.ts:1479–1495`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`; `src/farmbench/engine/scoring.ts` crops bucket | source-verified |
| Durable | Stand persists on `FieldState.cropStand` / zones and survives ticks and the year boundary; invariants check stand quality/sensitivities. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Plant work order creates persisted stand, population, depth, field history | `crop-completion.ts#applyPlantCompletion` | source-verified | Pass on unzoned fields |
| Overdue planter changes population/quality | `crop-completion.ts:931–961` | source-verified | Pass on unzoned fields; **Fail on default zoned fields (PL8-ZONE-CAL)** |
| Factory options real and change field state | `MACHINE_FACTORY_OPTIONS`, `applyPlantCompletion` | source-verified | Pass on unzoned fields; skipped on zoned path |
| Implement weight feeds compaction | `applyPlantCompletion:1183–1254`, `compactionAfterPass` | source-verified | Pass on unzoned fields; **skipped on zoned path (PL8-ZONE-CAL)** |
| `zoneStandPlanterParity` live consumer | `crop-zones.ts#zoneStandPlanterParity` | source-verified | Fail — exported, no live caller (folded into PL8-ZONE-CAL fix) |

## Stage findings

- **PL8-ZONE-CAL (High)** — the primary (zoned) plant path does not apply the calibration, precision-meter or compaction consequences the tool advertises. See stage 4 and `findings-and-fixes.md`.
- No "planted-acres counter with no stand" defect: stands are created on both paths; the gap is consequence parity, not stand existence.

Runtime behavior not re-probed.
