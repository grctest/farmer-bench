# Verification - guardian dogs

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`);
observability `full`; detail `herd`; perturbation `baseline`; difficulty `standard`; stance
`pragmatist`; horizon 365 (730 multi-year). No runtime probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#guardianWalkReduction`,
  `#withoutGuardianWalkStamp`, `#advanceSpeciesChoresNight`, `#speciesChoreAlerts`.
- `src/farmbench/engine/predation.ts#assignGuardian`, `#assignedGuardianReduction`,
  `#predationRisk`, `#predationRiskView`, `#predationProtectionEffect`,
  `#predationRecoveryPath`, `#chooseDisposalMethod`, `#DISPOSAL_METHODS`, `MAX_GUARDIAN_HERDS`.
- `src/farmbench/engine/wellbeing-system.ts#guardianDogDisposition`,
  `#guardianDogBiteProbability`, `#guardianDogLiabilityCents`, `#postGuardianDogLiability`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`DEADSTOCK_NOT_SALEABLE`).
- `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP`.
- `src/farmbench/catalog/data/animals/animals.json` `guardian_dog` row (committed-artifact).

## Replay / year-boundary assertions

- Walk stamps, yard flags, assignments, predation events and liability survive day 365.
- A replacement dog gets a new herd id and no inherited walk stamp.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
