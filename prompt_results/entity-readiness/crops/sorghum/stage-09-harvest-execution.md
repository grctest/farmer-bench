# Stage 9 — Harvest execution and quality grading

**Result: partially functional** (F gate partial: fixed test weight).
Gates E/R/X/F/O/S pass.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Header scope covers sorghum | `equipment.json:828` corn header `crop_scope` includes `sorghum`; `machinery.ts#headerCoversCrop`; `scheduler/machine-capability.ts:545/946` accept it | source-verified |
| Combine setting windows | `machinery.ts#COMBINE_SETTING_WINDOWS`; `registry-work-orders.ts:680` | source-verified |
| Combine loss / cracked dock | `harvest.ts#combineLossFromSettings`, `#crackedGrainDockPct` (machinery alias), `#headerMismatchOutcome`, `#rockIngestionOutcome`; live at `crop-completion-harvest.ts:1370-1380` | source-verified |
| Single lot-mint choke point, integer bushels | `harvest.ts#harvestToInventory` (Math.round at :843), `HEADER_MISMATCH_LOSS_PCT 18`, severe guard | source-verified |
| 56 lb/bu test weight persisted | `crop-completion-harvest.ts:1383-1385` (`grainTestWeightBand`, `harvestTestWeightLbPerBu`), `core/units.ts#BUSHEL_WEIGHT_POUNDS.sorghum` | source-verified |
| 110 bu/ac ceiling bounds lot | `yield.ts#yieldPotential(catalogMaxYield = 110)` at `crop-completion.ts:1051-1059`; all multipliers ≤1 except the bounded +5% establishment bonus | source-verified |
| Grade persists on lot; rejected work rolls back | `harvestToInventory` throws on invalid input; `crop-completion-harvest.ts` returns unchanged state on booking refusal; `state/invariants.ts#assertStateInvariants` | source-verified |
| **Test-weight quality channel dead for sorghum** | `crop-quality.ts#grainTestWeightBand` special-case at `:2793-2799` returns `published.max` (56) regardless of `cumulativeQuality`; `topGradeFloorForCrop = min(58, 56) = 56` → "light test weight" unreachable | **defect SG-05** |

## Full trace

- **Public tools.** `harvest_field` (field_work; `headerId`, `machineId`, `operatorId`,
  `concaveClearanceMm`, `fanSpeedRpm`, `groundSpeedKph`, `zoneId`/`zones[]`),
  `configure_machine` (`headerId`), `activate_work_order`, `inspect_lot`,
  `manage_storage`.
- **Registration/availability.** `tools/registry.ts#TOOL_REGISTRY`; harvest booking
  via `registry-work-order-harvest.ts#createHarvestWorkOrder`; activation gate shared
  with `machineCapabilityVerdict`.
- **Handlers.** `crop-completion-harvest.ts#applyHarvestCompletion` →
  `harvest.ts#harvestToInventory`.
- **Engine mutation.** One lot per field/zone with integer `quantity`, persisted
  `grade`, `moisturePct`, `testWeight`, `bruisePct`, `varietyId`, `programmeId`,
  `harvestReport`, `combineLossApplied: true`; `applyCombineLoss` stamp prevents
  double charging at Night (`harvest.ts#hasCombineLossApplied`); nutrient export
  reconciled by `settleCropNutrientsAtHarvest`.
- **Scheduler/Night caller.** `engine/scheduler/index.ts#createSchedulerSystem`;
  harvest settlement via work-order completion hooks; Night storage/grain-shrink in
  `market-system.ts` and `agronomy.ts`.
- **Persisted state/invariants.** `InventoryLot`, `WorkOrderEffectData`,
  `HarvestSummaryRecord` (`harvest-summary.ts#upsertHarvestSummary` keyed
  `fieldId:cropId:yearIndex`), `assertHarvestSummaryState`; `assertStateInvariants`.
- **Observation/alert.** `observe-views.ts#harvestExplainView` publishes
  `qualitySplit`, `yieldLimiters`, `pollinationPct`; `inspect_lot` shows grade, dock,
  test weight and provenance.
- **Ledger/NAV.** Harvest cost/repair post to ledger; lot book value enters NAV at
  `scoring.ts`; sale cash posts once via `settledLotPriceCents` + `sellSpotLot`.

## Defect

SG-05 (Medium): the explicit sorghum clamp in `cropQuality.ts#grainTestWeightBand`
pins realized test weight to 56 lb/bu for every stand. The `minTestWeightLbPerBu`
floor is also 56, so `harvestGrade` can never emit `light test weight` for sorghum —
a poor-quality stand cannot be docked through the test-weight channel. Other quality
channels (moisture, disease, sprout, cracked grain, DON) still downgrade, so this is
a partial mechanic rather than a core-loop failure.
