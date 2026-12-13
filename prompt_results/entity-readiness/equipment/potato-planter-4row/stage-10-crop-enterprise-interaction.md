# Stage 10: Interaction with the crop enterprise

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Stand creation | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`:758`) opens the potato stand with `targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi`, yield potential and cumulative quality. |
| Population | `planterPopulationFactor` × `finalStandFraction` (1 for potato) = `yieldPopulationFactor` (`crop-completion.ts:1004-1008`). |
| Calibration error | `planterSeedErrorPct` reaches the stand through the plant effect (`machinery-system.ts:1265-1290`). |
| Seedbed factors | `plantingSeedbedFactor`, `downForceEstablishmentFactor`, crusting/replant curves (`timing-curves.ts`). |
| N path | 200 lb/ac reference (`potato.json:120`); fertilizer application and uptake via `crop-nutrients.ts`; excess-N grade haircut `potatoExcessNitrogenGradeFactor` (`crop-quality.ts:118-125`). |
| Quality path | `potatoCureOutcome` consumes `cumulativeQuality`, soil temperature, delay and blight pressure (`crop-quality.ts:136-166`); `potatoBlightQuality(pressure)` is a pure pressure curve (`:106-109`). |
| Harvest | `applyHarvestCompletion` consumes stand yield/quality; stone dockage from `field.stoneLoad` (stone audit). |
| Observation | `get_field_status` stand stage/GDD/quality; harvest explain block (`observe-views.ts#harvestExplainView`). |
| Persisted state | `field.cropStand` (yield potential, cumulative quality, stage, target population). |
| Ledger / NAV | Growing-crop value via `crop-valuation.ts#growingCropValueCents`; harvest lot value at settlement. |
| Evidence class | source-verified. |

## Assessment

Planting is consequential: the stand's population factor, seedbed quality, down-force, calibration error, planting date and crusting all fold into persisted yield potential and cumulative quality, which then feed potato cure outcome and harvest settlement. The 200 lb/ac N reference is the same value the excess-N grade haircut uses. A mistimed or miscalibrated planting produces a real stand/quality outcome, not a notice. The effect persists into harvest. `potatoBlightQuality` itself remains a pure pressure curve, but the planter does not claim to feed it.

## Gaps

None.
