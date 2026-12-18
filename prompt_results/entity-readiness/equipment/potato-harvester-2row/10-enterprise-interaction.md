# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `harvest_field`, `store_root_crop`, `hire_contractor`, observation tools registered once |
| Reachable | PASS | root-crop binding requires an owned scoped lifter; `hire_contractor` offers a substitute path |
| Executed | PASS | `applyCropWorkOrderCompletion` → `applyHarvestCompletion` books lot and stone damage |
| Effective | PARTIAL | cure/grade/stone/bruise settlement persists, but full-store preflight is bushel-only and no dedicated potato-lift service exists |
| Observable and recoverable | PASS | `cureForecast` with grade risk + enabling tools; stone/frost disclosed pre-lift |
| Settled and durable | PASS | inventory lot and quality persist into `runTick` and sale; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action:** work-order harvest creation/activation/binding, `store_root_crop`, `hire_contractor`, `get_observations`.
- **Registration/availability:** registry + `availableToolsForState`; `machineCapabilityVerdict` binds the harvester as real capacity; `hire_contractor` allowed only when `externalLaborAllowed`.
- **Handler/engine mutation:** `applyCropWorkOrderCompletion` dispatches `harvest_crop` to `applyHarvestCompletion`, which calls `harvestQualityOverlay` and `stoneBruiseDockagePct`, computes BIN_FULL, posts the lot and books stone-ingestion repair cost + condition loss.
- **Effective math (symbols):** `harvestQualityOverlay` (potato) calls `potatoCureOutcome({soilTempC, daysDelayed, blightPressure, cumulativeQuality, excessNitrogenFactor})` → grade US No. 1 / No. 2 / sample and storability; `overlayBruisePct` adds stone-bruise and a non-scoped-digger +8%; `bruiseCeiling` caps the grade at ≥10%/≥25% bruise; `potatoFieldCureForecast` folds stone load into delay/blight/quality for the pre-lift forecast.
- **Scheduler/Night caller:** completion fires from scheduler/Night; `runTick` carries the persisted lot forward; `observe-views.ts#cureForecast` publishes grade risk with `enablingTools: ['harvest_field','store_root_crop']`.
- **Persisted state/invariants:** inventory lot `L-<order id>` with quality/grade/storability; field stand cleared; `stoneLoad`; post-call invariants.
- **Observation/alert:** `cureForecast`, `stoneLoad`, `stoneCeiling`, `frostDamagePct`, `gradeRisk`; `NOTICE-BIN-FULL` (bushel only).
- **Ledger/NAV:** stone damage posts `repairs` debit/`cash` credit; lot value carries the graded factor into sale settlement.
- **Symbols:** `engine/crop-quality.ts#potatoCureOutcome`, `#potatoBlightQuality`, `#harvestQualityOverlay`, `#potatoFieldCureForecast`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/storage-logistics.ts#rootOccupancyCwt`, `#storageCapacityAvailable`; `engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`.

## Entity-specific checks

- A stony or frosted field produces a real grade haircut (cure grade + bruise ceiling + stone dockage + stone-damage condition loss), not merely a notice.
- `potatoCureOutcome`/`potatoBlightQuality` consume persisted soil/blight/cumulative-quality/disease state at settlement; no caller grade is honoured.
- `hire_contractor` (`combine_harvest`) can fall back to `potato_harvester_2row` as a scoped specialist and call `applyCropWorkOrderCompletion`, so custom hire can book a real cwt lot — but no dedicated service is advertised (PH-CUSTOM-HIRE).
- BIN_FULL filters `capacityUnit === 'bu'`; potato yields `cwt`, so a full root cellar does not block the lift (PH-STORE-PREFLIGHT).

## Findings

[PH-STORE-PREFLIGHT](findings-and-fixes.md) (Medium), [PH-CUSTOM-HIRE](findings-and-fixes.md) (Medium).

Back to the [index](README.md).
