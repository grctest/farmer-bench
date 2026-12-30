# Stage 9 — Harvest execution and quality grading

## Verdict: Fully functional (source-verified)

Header compatibility, combine loss settings, cracked-grain dockage, rock
ingestion, header mismatch, test weight, oilseed grading, nutrient export,
integer pound quantities and lot persistence are all wired into the harvest
completion. The 2,200 lb/ac ceiling bounds the lot and no 56/60 lb/bu constant
is used on the sunflower grade path.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Header scope | `harvest_field` | `headerCoversCrop(corn_header_8row.scope, 'sunflower')` | order creation | header row | refusal `IMPLEMENT_INCOMPATIBLE` | mismatch loss if forced | `engine/machinery.ts#headerCoversCrop` | source-verified |
| Machine configure | `configure_machine` | `checkMachineConfigure` | order / harvest | machine config | configure readout | setup/combine factors | `engine/machinery.ts#checkMachineConfigure` | source-verified |
| Combine loss | `harvest_field` | `combineLossFromSettings` → rotor/cracked/dockage | harvest completion | `lot.harvestReport.crackedGrainPct` | `explain` | quantity + value | `engine/harvest.ts#combineLossFromSettings` | source-verified |
| Header mismatch | `harvest_field` | `headerMismatchOutcome` 18% loss + 5% dockage | harvest completion | `harvestReport` mismatch flag | — | `harvestToInventory` quantity/value | `engine/harvest.ts#headerMismatchOutcome` | source-verified |
| Rock ingestion | `harvest_field` | `rockIngestionOutcome` 25,000c + 2 days; `applyHarvestDowntime` | harvest completion | machine `readyTick`, repair | `machinery` alerts | ledger repair | `engine/harvest.ts#rockIngestionOutcome` | source-verified |
| Lot mint | harvest completion | `harvestToInventory` | `applyHarvestCompletion` | lot id `L-<orderId>`, `unit: 'lb'` | get_storage/sales | `valueCentsPerUnit` | `engine/harvest.ts#harvestToInventory` | source-verified |
| Grade path | harvest completion | `harvestGradeForCrop` + `grainGradeAfterDrying` + `effectiveGradeForLot` | harvest/sale | `lot.grade` | grade readout | `settledLotPriceCents` | `engine/crop-quality.ts#harvestGradeForCrop`, `engine/crop-quality.ts#grainGradeAfterDrying` | source-verified |
| Test weight | harvest completion | `harvestTestWeightLbPerBu` (28–32 band) | harvest | `lot.testWeight` | `qualitySplit` | grade bands | `engine/crop-completion-harvest.ts#harvestTestWeightLbPerBu` | source-verified |
| Oilseed dockage | harvest completion | per-bushel dockage converted to cents/lb via 30 lb/bu | harvest | `lot.harvestReport.dockageCentsPerBu` | — | value per lb | `engine/crop-completion-harvest.ts` | source-verified |
| Nutrient export | harvest completion | `settleCropNutrientsAtHarvest` capped to soil pool | harvest | soil N/P/K | `get_nutrient_status` | mass balance | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| 2,200 ceiling | harvest | `yieldPotential` = ceiling × soil × fitness × seedQuality × population(×0.9) | harvest | `harvestReport.yieldPotentialPerAcre` | `explain` | quantity | `engine/yield.ts#yieldPotential` | source-verified |
| Rejected rollback | harvest completion | `harvestToInventory` throws `ToolInputError` before state write | completion | — | error | no lot | `engine/harvest.ts#harvestToInventory` | source-verified |

## End-to-end trace

- **Exposed.** `harvest_field` (`field_work`, `*`) accepts machine/header/
  combine-setting arguments; `createHarvestWorkOrder` validates the header
  against the crop scope and `headerMismatchAtOrder` returns
  `IMPLEMENT_INCOMPATIBLE` + `configure_machine` for a wrong header.
- **Executed.** At completion, the machine is looked up and
  `combineLossFromSettings` receives the persisted settings plus cal-settings
  (with the oilseed dockage price converted from cents/bu to cents/lb via the
  30 lb/bu midpoint). It returns rotor loss, cracked-grain percent and
  per-bushel dockage; `cracked > 8%` downgrades the grade to `sample`.
  Lodging from the cut-day weather adds bounded rotor loss.
- **Header / rock.** A forced mismatch prices 18% field loss + 5% dockage;
  stony ground without an engaged trap posts `ROCK_INGESTION_DAMAGE_CENTS`
  (25,000) and two days' downtime through `applyHarvestDowntime`.
- **Lot.** `harvestToInventory` requires a finite non-negative quantity and
  a non-null base price, rounds the quantity to a safe integer in the stand's
  `yieldUnit` (`lb`), persists `grade`, `moisturePct`, `testWeight`,
  `birdDamagePct`, `valueCentsPerUnit` and the harvest report. `harvestToInventory`
  rejects a missing/zero `valueCentsPerUnit` and refuses cover/null-price
  crops before writing; a failed work order does not mint a lot.
- **Grade.** `harvestGradeForCrop` + `grainGradeAfterDrying` and
  `effectiveGradeForLot` price the oilseed lot; `grainGradeAfterStorageDays`
  ages it in storage; `gradeDiscountFromPriceCents` prices the grade haircut
  at settlement.
- **Bounds.** `yieldPotential` is the catalog ceiling (2,200) times
  non-positive soil-class, planting-fitness, seed-quality and population
  multipliers (the 0.9 final-stand fraction is now applied), so a normal lot
  cannot exceed the 2,200 lb/ac ceiling.

## Findings (this stage)

No new harvest-execution finding. F-02 (severe gate at non-elevator outlets)
is recorded in stage 10/12.

## Stage conclusion

Harvest execution and oilseed grading are complete, unit-correct and guarded.
The lot is in pounds and integer quantities; rejected harvest paths fail closed.

