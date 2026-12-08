# Verification

## Fixed setup

Seed 42, current ruleset, livestock detail "herd", opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What was verified

- Read the non-test Markdown directly under `lat.md/` for livestock systems, livestock, nutrient/herd detail, community/welfare, environmental systems, crops, events/markets, marketing channels, tool catalog/plumbing/domains, compliance, finance and Night finance, plus root README/CHANGELOG where relevant.
- Traced the provider-visible sheep surface: `get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation`, `get_observation`, `get_profit_levers`, `buy_livestock`, `order_input`, `manage_pasture`, `lease_pasture`, `register_species_detail`, `perform_species_chore`, `manage_livestock`, `husbandry_task`, `manage_herd_work`, `shear_wool`, `manage_forage`, `sell_product`, `process_livestock`, `send_to_processing`.
- Traced `SPECIES_CHORES`, `performSpeciesChore`, `speciesChoreAlerts`, `advanceSpeciesChoresNight`, `routineOperatorSkill`, `applyRoutineProcedure`, `scheduleHerdWorkDay`, `runHoofTrimSession`, `runWeighSession`, `runDrenchDecision`, `advanceHerdWorkNight`, `shearWool`, `shearReliefActive`, `shearingYield`, `checkRotation`, `grazePaddock`, `stockingDensityAuHa`, `overstockingMortalityUplift`, `checkHousingCapacity`, `advancePredationNight`, `livestockSaleGate`, `sellLivestockProduct`, `speciesForLivestockProduct`, `manageLivestockDepth`, and `marketsToolEntries`.
- Re-checked F12-02 at its current owner: `shearWool` calls `recordCareTask('shear')` (`src/farmbench/engine/animal-enterprises.ts:290`), and `recordCareTask` writes `lastShearYearIndex/day` (`src/farmbench/engine/care.ts:573-577`), the fields `shearReliefActive` reads (`src/farmbench/engine/livestock-husbandry.ts:1828-1829`). **F12-02 is not reproduced in current source.**
- Found F12-03 and F12-04.

## What was not verified

- No dispatcher or 365-day run was executed; no bun test, check chain or model provider was used.
- Sheep/lamb profitability on seed 42 is **not established**; source arithmetic cannot prove runtime success.
- Detailed seeded outcomes (disease, predation, drench resistance, sale prices) were not re-probed.

## rg/grep queries used

- `SPECIES_CHORES|registerSpeciesDetail|performSpeciesChore|speciesChoreAlerts|advanceSpeciesChoresNight|speciesHusbandryToolEntries`
- `routineOperatorSkill|applyRoutineProcedure|ROUTINE_PROCEDURES|scheduleHerdWorkDay|runHoofTrimSession|runWeighSession|runDrenchDecision|advanceHerdWorkNight`
- `shearWool|woolLastShearYearIndex|shearReliefActive|shearingYield|livestockProductLotAmounts`
- `checkRotation|grazePaddock|PADDOCK_REST_DAYS_REQUIRED|RESIDUAL_MIN_CM|stockingDensityAuHa|overstockingMortalityUplift|checkHousingCapacity|advancePredationNight`
- `sellLivestockProduct|speciesForLivestockProduct|manageLivestockDepth|marketsToolEntries|livestockSaleGate`

## Evidence summary

- Stages 1, 2, 4, 5, 6 and 7: fully functional at source level.
- Stage 3: partially functional (F12-03); Low schema drift (F12-04).
- F12-02: no longer reproduced.

Overall: **Partially functional**; economic result **not verifiable** without an authorized fixed-seed probe.

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, harness, model provider and lat CLI were not run):

- F12-03: **confirmed**. `careHerd` is read (`species-husbandry.ts:519`) but the final herd write
  uses `herd.healthPct` (`:536`), discarding the care-task health delta. Fix assessed valid.
- F12-04: **confirmed**. Tool text at `tools/registry/species-husbandry.ts:48` still says
  "counting only, no saleable lot"; the handler mints the graded egg lot at
  `species-husbandry.ts:415-444`.
- F12-02 (context): still not reproduced -- `recordCareTask('shear')` writes
  `care.lastShearYearIndex/day` (`care.ts:573-577`) which `shearReliefActive` reads
  (`livestock-husbandry.ts:1828`).
- NEW-01: the `perform_species_chore` wrapper drops `result.data` on failure
  (`tools/registry/species-husbandry.ts:71-74`), losing the engine's `reason`
  (`species-husbandry.ts:456-461`, `:487-494`, `:393-399`).

Grep/read queries used in this pass: `healthPct|recordCareTask|careHerd` over
`engine/species-husbandry.ts`; `shearReliefActive|lastShearYearIndex` over
`engine/livestock-husbandry.ts` and `engine/care.ts`; `code: result.code` over `tools/` to compare
failure-data forwarding.

Could not re-verify: seeded disease/predation/drench outcomes, sale prices and 365-day
profitability (need a runtime probe). Evidence classes: all enhancement claims are
**source-verified**.
