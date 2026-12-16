# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/species-husbandry.ts`: `SPECIES_CHORES` (176) table read in full, `performSpeciesChore` (279) guards, dispatch branches (brooder/litter/eggs/repair/water/mortality at 531), ledger tail (posting after branch), `guardianWalkReduction` (602), `advanceSpeciesChoresNight` and its caller (`labor-system.ts:548`).
- `src/farmbench/engine/predation.ts#assignedGuardianReduction` (268).
- `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`.

## Evidence classes
- source-verified: all claims.
- historical: prior finding ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
