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
