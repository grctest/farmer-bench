# Verification - species-chore steward farmer

## What verified

- Tool registration and phase for `register_species_detail`,
  `perform_species_chore`, `get_species_status`,
  `dispose_contaminated_eggs`
  (`src/farmbench/tools/registry/species-husbandry.ts`).
- `SPECIES_CHORES`, `performSpeciesChore`, `registerSpeciesDetail`,
  `speciesChoreAlerts`, `speciesChoreProjection`,
  `advanceSpeciesChoresNight`, `guardianWalkReduction`
  (`src/farmbench/engine/species-husbandry.ts`).
- `CARE_TASK_SPECS`, `careStatus`, `herdIsNeglected`, `recordCareTask`
  (`src/farmbench/engine/care.ts`).
- `registerPredation`, `predationRisk`, `assignedGuardianReduction`,
  `advancePredationNight`, `assignGuardian` (`src/farmbench/engine/predation.ts`).
- Night caller: `runNightDomainPasses` -> `advanceSpeciesChoresNight`
  (`src/farmbench/engine/labor-system.ts:514`).
- Alerts merged into observation and the species-chore view
  (`src/farmbench/engine/observe-views.ts:3405`, `:4129-4132`).

## What did not verify

- No runtime dispatcher probe; no `bun test`, check chain or model provider.
  All behavioral claims are source-derived.
- Economic viability is not established; no 365-day fixed-seed run.

## rg queries used

- `advanceSpeciesChoresNight|speciesChoreAlerts|speciesChoreProjection`
- `guardian_dog`
- `export (function|const) (collectableEggUnits|layerProductionFactor|floorEggDegradationFor|broodinessSuppressionFor|poultryFlockObservation|EGG_CENTS_PER_DOZEN)`

## Evidence summary

| Claim | Class |
| --- | --- |
| Chores post balanced labour/cash and persist stamps | source-verified |
| Night pass runs for owner-only and crew farms | source-verified |
| Guardian walk consumed only via `assignedGuardianReduction` | source-verified |
| `mortality_pickup` limited to three detail kinds | source-verified |
| Operator qualification required but undocumented | source-verified |
| Persona profitability | not verifiable |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime "not re-probed".

## Enhancement pass

Re-verified against the current tree (source-verified only; runtime not
re-probed):

- `src/farmbench/engine/species-husbandry.ts` in full: `SPECIES_CHORES`
  (`:177-241`), `detailKindFor` (`:265-272`), `performSpeciesChore`
  (`:275-580`), `guardianWalkReduction` (`:590-634`), `speciesChoreAlerts`
  (`:657-765`), `speciesChoreProjection` (`:771-792`), `registerSpeciesDetail`
  (`:795-814`), `advanceSpeciesChoresNight` (`:928-1072`).
- `src/farmbench/tools/registry/species-husbandry.ts` in full: description and
  operator gate (`:47-67`), `get_species_status` (`:78-108`).
- `src/farmbench/engine/predation.ts:200-459`: `registerPredation`
  (`:233-262`), `assignedGuardianReduction` (`:272-294`), `assignGuardian`
  (`:304-345`), `predationRisk` (`:368-434`).
- `src/farmbench/engine/care.ts:380-479`: `careStatus` (`:402-453`),
  `herdIsNeglected` (`:456-458`).
- `src/farmbench/engine/observe-views.ts`: alert merge `:3405`, projection
  `:4130-4131`.
- `src/farmbench/engine/labor-system.ts`: Night caller `:514` (also
  `advancePredationNight` at `:505`).
- `src/farmbench/engine/herd-work.ts:50`, `:126-190`: `HERD_CHORE_PHASE_CAP`
  and `recordDirectHerdChore`, and its callers in
  `registry-livestock.ts:348` and `registry/scheduler.ts:371,425,515`.
- `src/farmbench/catalog/schemas.ts:323-333`: canonical animal ids
  (`dairy_cow`, `beef_cow_calf`, `swine`, `feedlot`, `guardian_dog`, ...).
- Design docs read: `lat.md/livestock-systems.md#Species-specific husbandry`
  (`:145-173`), `lat.md/scheduler.md#Work orders`/`#Capacity` (`:1-53`).

Not re-verified: no dispatcher or 365-day run; economic viability unchanged
(not established). Read/grep queries used: `advanceSpeciesChoresNight|
advancePredationNight`, `speciesChoreAlerts|speciesChoreProjection`,
`HERD_CHORE_PHASE_CAP|recordDirectHerdChore|herdChoreOvertimeCostCents`,
`dairy_cow`, `guardian_dog`.

Evidence-class summary: 9 findings (7 original + 2 new), all
source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
