# 09 — Harvest execution and quality grading

**Scope:** matched corn header, calibrated combine, combine settings, cracked-grain dockage, rock ingestion, integer bushels, test weight, 195 bu/ac ceiling, grade persistence and rollback.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `harvest_field` / work-order variants | pass (`registry-work-order-harvest.ts`) | source-verified |
| Effective | `corn_header_8row` crop scope includes `corn_early` | pass (`equipment.json` crop_scope) | committed-artifact |
| Effective | `headerCoversCrop` / `headerMismatchOutcome` | pass (`machinery.ts:1029`, `harvest.ts:460`) | source-verified |
| Effective | `checkMachineConfigure` validates pairing | pass (`machinery.ts:894`) | source-verified |
| Effective | `combineLossFromSettings` / `crackedGrainDockPct` | pass (`harvest.ts`, `machinery.ts:1828`) | source-verified |
| Effective | Combine loss applied once | pass — `applyCombineLoss` in `machinery-system.ts`, `hasCombineLossApplied` single-writer stamp | source-verified |
| Effective | Rock ingestion | pass — `rockIngestionOutcome` (`harvest.ts:542`) | source-verified |
| Effective | `harvestToInventory` creates integer-bushel lot | pass (`harvest.ts`) | source-verified |
| Effective | Test weight inherited from corn profile | pass — 56 lb/bu via alias (`crop-completion-harvest.ts:815`) | committed-artifact + source-verified |
| Effective | Severe-moisture gate near 22% | pass — inherited corn profile; `effectiveGradeForLot`/`assertLotSaleable` | source-verified |
| Effective | 195 bu/ac ceiling bounds the lot | pass — yield potential reads `crop.yield_ceiling.quantity` (195) | source-verified |
| Effective | Rejected completion rolls back | pass — effect-driven settlement; completion only persists lot on success | source-verified |

## End-to-end trace

1. **Booking:** `harvest_field` validates header scope against the crop, combine settings against `COMBINE_SETTING_WINDOWS`, and rock-trap state. Any mismatch (e.g. a `corn`-only header) is refused or priced as mismatch loss.
2. **Completion:** `applyHarvestCompletion` computes biological yield (`yieldPotentialPerAcre × cumulativeQuality`), applies harvest efficiency and delay spoilage, grades through `harvestGrade`/`harvestGradeForCrop`, and applies combine loss.
3. **Lot creation:** `harvestToInventory` mints a lot with integer bushels, settled moisture, grade, test weight and provenance; the 195 bu/ac ceiling is read from the `corn_early` catalog row.
4. **Nutrient reconciliation:** `settleCropNutrientsAtHarvest` debits the soil pool by the per-bushel removal for the realized lot.
5. **Grade/refusal:** `effectiveGradeForLot` reads the persisted grade/moisture/DON; a severe-moisture lot is graded `sample` and refused at outlets that do not accept sample.
6. **Rollback:** a rejected work order returns an error and leaves no lot, no cash and no nutrient debit.

## Stage verdict

**Functional (source-verified).** Header/combine/harvest/grade/settlement paths are wired for `corn_early` through explicit aliases and the 195 bu/ac ceiling is not bypassed. No runtime probe was performed.
