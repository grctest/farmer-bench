# Gate 2 — Immediate and stateful

Verdict: **Partially functional**.

The first material effect for each reachable trigger is a persisted state mutation: stand `cropStand` (GDD, stage, `plantingFitness`, `qualityHistory`), lot `bruisePct`/`grade`/`valueCents`/`storageQuality`, `field.fieldHistory`, and `specialtyContracts`. Two prompted immediate effects are not persisted as claimed: rough hand-handling (dead parameter path, so no bruise) and a harvest-window failure (no mutation at all).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | As gate 1: `plant_field`, `harvest_field`, `hold_produce`, `spray_field`, `sell_direct`/`sell_spot`. |
| Registration / availability predicate | Unchanged from gate 1 (`TOOL_REGISTRY` + `availableToolsForState`). |
| Handler → mutation | `applyPlantCompletion` writes `cropStand.plantingFitness`; `createOperationWorkOrder` + `activate_work_order` create/mutate `workOrders`; `harvestToInventory` creates the `L-<orderId>` lot; `advanceStoredCropQuality` (Night) rewrites `storageQuality.storageLossPct`, `chillingPct`, `grade`, `valueCents`; `file_specialty_document` mutates `signedSpecialtyContracts.contracts[].documents`. |
| Scheduler / Night caller | planting/harvest completion in `crop-completion.ts` and `crop-zone-commit.ts`; Night holding decay in `agronomy.ts` and `advanceStoredCropQuality`. |
| Persisted before → after | (a) Soil temp 8 °C plant: `cropStand.plantingFitness` drops by date factor and seed quality; `plantingFitness*0.7` if post-final-planting. (b) Frosty harvest: `lot.frostInjuryPct = pumpkinFrostInjuryPct(...)`, `lot.grade = B/C` ceiling, `lot.valueCents` reduced by `quantityFactor` and `valueFactor`. (c) `hold_produce` 5 °C: Night writes `storageQuality.chillingPct` up to 30 and `grade='chilled'` (0.25 discount). (d) Warm/wet hold: `storageLossPct` rises to 0.22, `grade='rotted'` at ≥0.2. |
| Observation / alert | `get_field_status` and `get_storage_status` read the persisted fields; `crop:pumpkin_frost` fires at frostInjury ≥10. |
| Recovery action | Replant, frost-override harvest, re-cool, sort, dispose. |
| Buyer disposal gate | `lotGradeHoldQuarantineBlock` refuses `rotted` at sale; `settledLotPriceCents` applies `GRADE_DISCOUNTS`. |
| Ledger / NAV settlement | Holding decay directly lowers `inventory[].valueCents` (NAV). Harvest/sale post `crop_sales` once. |
| Source symbols and evidence class | `engine/crop-completion.ts#applyPlantCompletion`; `engine/crop-quality.ts#harvestQualityOverlay`, `#advanceStoredCropQuality`, `#pumpkinFrostInjuryPct`; `engine/crop-zone-commit.ts#applyZoneHarvestCompletion`; `engine/agronomy.ts` Night pass (source-verified). |

## Missing immediate effects

- `handHarvestHandling: 'rough'` is never passed by the live harvest paths (`crop-completion-harvest.ts`, `crop-zone-commit.ts`), so the 18% bruise overlay in `harvestQualityOverlay` is unreachable (F-05).
- `harvestWindowBlock` returns `null` for pumpkin, so harvesting after Oct 20 produces only a `+2` bruise point for `daysDelayed > 7` and no window state (F-06).
- The `immature` grade branch requires `!mature`; harvest requires a mature stand, so no immature lot is created (F-11).

**Verdict: Partially functional.**
