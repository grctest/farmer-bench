# Stage 09 — Harvest execution and quality grading

## Scope checked

Small-grain header on a calibrated combine; `checkMachineConfigure`,
`headerCoversCrop`, `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`,
`headerMismatchOutcome`, `rockIngestionOutcome`; integer bushels; 32 lb/bu; 16% severe
gate; grade/dockage persisted; soil nutrient export; rollback of rejected work;
90 bu/ac ceiling; straw byproduct lot.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Machine/header fit | `configure_machine` / `activate_work_order` | active harvest machine | `checkMachineConfigure`, `headerCoversCrop`; `grain_header_20ft` crop_scope includes oats | machine config | refusal/enabling tool | `engine/machinery.ts#checkMachineConfigure`, `headerCoversCrop` | source-verified | Pass |
| Combine settings | `harvest_field` | harvest args | `combineLossFromSettings` sets rotor/cracked loss & dockage; `crackedGrainDockPct` | lot dockage/quantity | harvest report | `engine/harvest.ts#combineLossFromSettings`, `machinery.ts#crackedGrainDockPct` | source-verified | Pass |
| Header mismatch | harvest args | harvest | `headerMismatchOutcome` 18% loss + 5% dockage unless acknowledged | lot quantity/dockage | order data | `engine/harvest.ts#headerMismatchOutcome` | source-verified | Pass |
| Rock ingestion | harvest completion | — | `rockIngestionOutcome` 25,000 cents + downtime when trap not engaged | machine `outOfService`, ledger | notice | `engine/harvest.ts#rockIngestionOutcome` | source-verified | Pass |
| Lot mint / rollback | `harvest_field` | completion | `harvestToInventory`; integer quantity; rejected work leaves state untouched | `inventory[]` lot | harvest summary | `engine/harvest.ts#harvestToInventory` | source-verified | Pass |
| Grade / test weight / moisture | completion | — | `harvestGradeForCrop` (13% ceiling, 32 lb/bu floor 32), lot stores moisture/grade/TW | lot fields | lot readout | `crop-quality.ts#harvestGradeForCrop`, `grainTestWeightBand` | source-verified | Pass |
| Nutrient reconciliation | completion | — | `settleCropNutrientsAtHarvest` capped by soil pool | soil pool + `soilNutrientUptakeKgHa` | harvest summary | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified | Pass |
| 90 bu/ac ceiling | yield | — | `yieldPotential` caps at catalog max 90 bu/ac | lot quantity bounded | field status | `engine/yield.ts#yieldPotential` | source-verified | Pass |
| Straw byproduct | completion | `straw_yielding` | `strawLot` appended with quantity/value from `STRAW_HARVEST_RECOVERY_FRACTION` | `straw-bedding` lot | inventory | `crop-completion-harvest.ts:651,1715` | source-verified | Pass — persisted, no sale outlet (F-06) |
| Combine double-charge guard | Night | — | `hasCombineLossApplied` single-writer stamp prevents duplicate dockage | lot `combineLossApplied` | — | `engine/harvest.ts#hasCombineLossApplied`, `machinery-system.ts#applyCombineLoss` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — `harvest_field` accepts `machineId`, header settings and optional
   `headerId`; `configure_machine` validates the header.
2. **Reachable** — a mature stand with a trafficable field and a compatible machine can
   be harvested; a mismatch is rejected or explicitly acknowledged with priced loss.
3. **Executed** — the work order binds a machine/operator; completion calls the harvest
   grader, applies combine/header/rock outcomes, settles nutrients and mints the lot.
4. **Effective** — the 32 lb/bu test weight, 90 bu/ac ceiling, 13% grade ceiling and
   16% severe gate bound the lot; combine settings change quantity/dockage; straw is a
   distinct persisted lot.
5. **Observable** — the harvest report, lot grade/moisture/TW/dockage and harvest summary
   are readable through `get_field_status`/`manage_harvest`.
6. **Settled/durable** — the lot is persisted, soil export is debited, and a rejected
   completion does not mint a lot (state rolled back by the dispatcher invariant).
7. **Repeatable** — the same settings/grade path runs each season and replant.

## Assessment

Source-verified pass. The combine/grade/nutrient loop is live. Straw is generated as a
real lot but has no registered sale path (F-06).
