# Verification - guardian dog

## Checked

- Source-first document read.
- Current source: `animals.json` dog row, `WORKING_DOG_CAP`, `HERD_HOUSING_CAPS`/`HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`/`SPECIES_GROWTH_CURVES` absence, `SPECIES_CHORES` (`walk_guardian_dogs`), `guardianWalkReduction`, `predationRisk`/`installPredatorControl`, `registry/predation.ts` `assign_guardian`, `guardianDogBiteProbability`, calibrated dog baseline.

## Not checked

- No test/provider/dispatcher probe. The realized predation-loss delta, bite liability and second-cycle durability are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
