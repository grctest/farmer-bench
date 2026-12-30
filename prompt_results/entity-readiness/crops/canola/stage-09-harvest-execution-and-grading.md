# 9. Harvest execution and quality grading

## Scope

Header scope, combine configuration/settings, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome`, integer bushels, 50 lb/bu, 13% severe gate, grade/dockage, nutrient export, rollback, 60 bu/ac ceiling, oilseed grading.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Machine configure | `configure_machine` | machine tool | `machinery.ts#checkMachineConfigure`; `headerCoversCrop` | machine header/attachment config | switch time/repair | source-verified |
| Header scope | `harvest_field` `headerId` | `*` | `headerMismatchAtOrder`; `grain_header_20ft.crop_scope` includes canola | `effectData.headerMismatch` | refused or priced 18% + 5% dockage | source-verified |
| Combine settings | `harvest_field` concave/fan/speed | `*` | `harvest.ts#combineLossFromSettings` (cracked <3 mm concave or >1200 rpm fan; rotor >20 mm/7 kph; caps) | `combineLossApplied`; `crackedGrainPct` | `crackedGrainDockPct` / price × cracked × 0.5 | source-verified |
| Rock ingestion | `harvest_field` with rock trap | `*` | `harvest.ts#rockIngestionOutcome` | `rockOutcome.damageCostCents`, `readyTick`, `outOfService` | 25,000¢ + 2 days downtime if no trap | source-verified |
| Nutrient export | harvest completion | automatic | `settleCropNutrientsAtHarvest` (canola 1.6 lb N/bu; capped) | `field.soil` pools | yield/cost basis | source-verified |
| Integer bushels | `harvestToInventory` | automatic | `Math.round(harvestedQuantity)` safe integer; canola unit `bu` | `lot.quantity` | sale quantity | source-verified |
| Test weight / grade | harvest completion | automatic | `grainTestWeightBand('canola')` 50 lb; `harvestGrade`; canola shatter ≥20% → US No. 2 ceiling | `lot.grade`, `lot.testWeight` | grade discount | source-verified |
| 60 bu ceiling | planting ceiling | automatic | `yieldPotential` catalog 60 × 0.65 stand × soil/fitness; `biologicalYield` | `stand.yieldPotentialPerAcre` | lot quantity bounded | source-verified |
| Rejected work rollback | `harvest_field` | `*` | gates return refusal before `harvestToInventory`; dispatcher returns original state | no lot minted | no cash | source-verified (mechanism) |
| Disease grading | harvest completion | automatic | canola skipped by `sclerotiniaHarvestSettlement` | `diseaseFactor=1`, `diseaseGrade=null` | missing loss | source-verified (CAN-A01) |

## Trace

`harvest_field` binds a combine and header; incompatible headers are refused at order creation (or explicitly acknowledged and priced). `combineLossFromSettings` prices cracked grain from a too-tight concave or excessive fan and rotor loss from high ground speed / concave, charging cracked-grain dockage. `harvestToInventory` rounds to integer bushels, stamps the 50 lb/bu lot test weight and grade, and deducts header mismatch loss/dockage when acknowledged. Harvest settlement exports N/P/K, caps the standing yield at the catalog ceiling × 0.65 stand fraction, and consumes the combine-loss single-writer stamp. Rejected orders return a coded refusal without minting a lot. The canola oilseed grading path uses the 50 lb/bu band; the missing canola disease settlement is CAN-A01.

## Findings

- CAN-A01 (High): canola harvest disease settlement is skipped.
- CAN-A10 (Low): the stand-count verification-generated replant order is unseeded (post-harvest replant path).

## Verdict

**Partially functional.** Header/combine, integer bushels, test weight, grade, dockage, nutrient export and ceiling are source-wired; the disease grading path is absent. No runtime probe.
