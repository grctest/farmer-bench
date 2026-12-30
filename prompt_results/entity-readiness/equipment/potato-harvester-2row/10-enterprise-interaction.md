# 10. Interaction with the crop and enterprise served

## Scope

Whether the harvester's economic case (grade preservation) is real: `potatoCureOutcome`, `potatoBlightQuality`, stone/bruise docking, harvest completion, observation disclosure and persistence into sale.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Cure grading from persisted state | `potatoCureOutcome` (`src/farmbench/engine/crop-quality.ts` 161), called by `harvestQualityOverlay` (crop-quality.ts 1014) with soil temp, delay, blight pressure, cumulative quality, days-early, excess-N | source-verified | Pass — returns grade, curingDays, storability, storageLossPctPer30Days |
| Blight quality | `potatoBlightQuality` (131) applied in `agronomy.ts` (1793, 2288) to the stand's cumulative quality; persisted `field.cropQuality.blightPressure` read at harvest (crop-quality.ts 1013) | source-verified | Pass |
| Stone load -> bruise/grade and quantity dock | `harvestQualityOverlay` (952–966) computes bruise ceiling (≥10 → US No. 2, ≥25 → sample); `crop-completion-harvest.ts` `stoneDockage` reduces quantity; `bruiseGrade` caps grade (1334–1350) | source-verified | Pass |
| Lift booked through the completion path | `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts` 1743) → `applyHarvestCompletion`; field effects via `applyFieldOperationCompletion` (`crop-operations.ts` 1645) | source-verified | Pass |
| Lot quality survives into sale | `harvestToInventory` writes `lot` with `grade`, `valueCentsPerUnit`, `bruisePct`, `storageQuality`; stored in `state.inventory` and consumed by `spotQuoteForLot`/`sell_spot` | source-verified | Pass |
| Cure status / risk in observation | `potatoFieldCureForecast` (`crop-quality.ts` 243) → `buildObservation` (`observe-views.ts` 5371) `cureForecast` with `gradeRisk`, `predictedGrade`, `enablingTools: ['harvest_field']` | source-verified | Pass — test PH2-010 committed |
| Warm, delayed, stony field yields real haircut not a notice | `potatoCureOutcome` lower storability -> `valueFactor = 0.75 + 0.25×storability`, grade 'sample' | source-verified | Pass |
| Stony/frosted field yields a real grade haircut | `harvestFrostOutcome` prices `frostQualityRisk` into `valueFactor` (`crop-completion-harvest.ts` ~1400) and `frostOverride` into the lot | source-verified | Pass |
| Stone ingestion damages `order.machineId` | `postHarvestLedger` (crop-completion-harvest.ts 618) | source-verified | Defect for the tractor+lifter binding — HARV-08 |
| Full root store does not stop the lift | `BIN_FULL` preflight bushel-only (crop-completion-harvest.ts ~746–790) | source-verified | Defect — HARV-02 |
| Lot joined to a root store | after lift, `store_root_crop` assigns `storageStructureId`; auto-builds a root store for cash if unnamed | source-verified | Pass as a separate step |

## End-to-end trace

- **Public tool/action**: `harvest_field` / `create_harvest_work_order`, `activate_work_order`, `store_root_crop`, `get_field_status`, `get_observation`, `sell_spot`.
- **Schema**: harvest accepts `fieldId`, `machineId`, `headerId`, `frostOverride`, `trafficOverride`; root store tool takes `lotId`, `structureId`, cellar conditions.
- **Handler → engine**: `createHarvestWorkOrder` validates then creates the order; scheduler advances; `applyCropWorkOrderCompletion` books the lot; `applyFieldOperationCompletion` settles field chemistry.
- **Scheduler/Night caller**: `runScheduler` completion calls `applyCropWorkOrderCompletion` (scheduler/index.ts ~2620); Night storage pass ages root lots.
- **Persisted state**: `field.cropStand` (cumulativeQuality, stage), `field.cropQuality`, `state.inventory[]` lots (`grade`, `bruisePct`, `storageQuality{curingDays, storability, storedDay}`), `harvestSummaries[]`.
- **Observation/alert**: `FieldObservation.cureForecast`, `stoneBruiseRiskPct`, stone-over-ceiling alert.
- **Ledger/NAV**: harvest posts no revenue until sale; lot value forms inventory NAV; `valueCentsPerUnit` reflects `valueFactor`.
- **Invariants**: lot/quality state validated by `assertHarvestSummaryState` and `assertStateInvariants`.

## Verdict

**Partially functional**. Grade preservation from cure, blight, stone and frost is genuinely modelled and persisted into the lot; the two defects are the missing root-store preflight at lift (HARV-02) and stone-ingestion condition loss landing on the tractor rather than the lifter in the valid binding (HARV-08).
