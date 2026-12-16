# Verification - small-ruminant sheep/lamb farmer

## Recorded inputs

Seed `12`, ruleset `realism_v1`, opening `standard`, horizon 365 days, livestock detail `individual`. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Group | Symbols (owner) |
|---|---|
| Species chores | `SPECIES_CHORES` (`species-husbandry.ts:176`), `hoof_check`/`parasite_check`/`walk_guardian_dogs` (`:198,205,212`), `performSpeciesChore` (`:275`), `guardianWalkReduction` (`:602`), `speciesChoreAlerts` (`:666`), `registerSpeciesDetail` (`:804`), `advanceSpeciesChoresNight` (`:937`); tool entry `src/farmbench/tools/registry/species-husbandry.ts:21` |
| Routine procedures | `ROUTINE_PROCEDURES` (`routine-husbandry.ts:36`), `routineOperatorSkill` (`:122`), `applyRoutineProcedure` (`:210`) |
| Herd work | `scheduleHerdWorkDay` (`herd-work.ts:274`), `runWeighSession` (`:351`), `runHoofTrimSession` (`:436`), `runDrenchDecision` (`:476`), `advanceHerdWorkNight` (`:617`); tool `src/farmbench/tools/registry/herd-work.ts:92`; Night `labor-system.ts:547` |
| Direct husbandry/parasites | `manageLivestockHusbandry` (`registry-livestock-husbandry.ts:77`), `handleParasiteActions` (`registry-livestock-parasites.ts:26`), `drenchEfficacy` (`livestock-husbandry.ts:938`) |
| Shearing | `shearWool` (`animal-enterprises.ts:266`), `livestockProductLotAmounts` (`:158`), `shearReliefActive` (`livestock-husbandry.ts:1795`), `shearingYield` (`:1811`), shared `woolLastShearYearIndex` (`:2021`) |
| Grazing/housing/predation | `PADDOCK_REST_DAYS_REQUIRED` 21, `RESIDUAL_MIN_CM` 8, `grazePaddock`, `checkRotation` (`grazing.ts:68,70,256,512`); `stockingDensityAuHa`, `overstockingMortalityUplift` (`housing-grazing.ts:138,170`); `checkHousingCapacity` (`housing.ts:668`); `advancePredationNight` (`predation.ts:868`) |
| Sales/gates | `sellLivestockProduct` (`registry-livestock-sales.ts:461`), `speciesForLivestockProduct` (`:128`), `manageLivestockDepth` (`registry-livestock-depth.ts:189`), `livestockSaleGate` (`livestock-sale-gate.ts:471`), `procedureAdjustedSaleCents` (`:145`) |
| Species/calibration | `ANIMAL_IDS` (`catalog/schemas.ts:319`), `SPECIES_LIFECYCLE_BASELINES` (`calibrated-livestock.ts:38`), `dailyMortality` (`livestock-reserves.ts:194`) |

## What the source establishes

- Every traced stage has a registered tool, a handler that mutates persisted herd state, and a Night or daily caller where one is required.
- Wool, drench and procedure paths share their gates rather than forking.

## What the source cannot establish

- Profitability or survival of the sheep enterprise over a fixed-seed 365-day run, or the realised wool/lamb margin.
- Dispatcher-level runtime success: no probe was authorized or run.
