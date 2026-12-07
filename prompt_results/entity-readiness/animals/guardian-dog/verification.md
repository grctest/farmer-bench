# Verification - guardian dog

## Method

Source-first audit of the current tree. Verified in this session:

- `WORKING_DOG_CAP = 4`, present in both `HERD_CAPACITY_CAPS` and `HERD_HOUSING_CAPS`; `WORKING_DOG_LIMIT_EXCEEDED` on a fifth dog.
- No `SPECIES_RATIONS` or `SPECIES_GROWTH_CURVES` entry for the dog; calibrated baseline `{0 market days, FCR 3, mortality 0.0002, manure 0.5}`.
- `guardianWalkReduction`: freshness decay from the persisted walk stamp, head and health factors, zero below 40% health.
- `guardianHerdReduction`: reads `guardianHerdIds`, validates live guardians, bounded max references.
- `assignGuardian`: the only writer, rejects dead/low-health dogs without mutation.
- `installPredatorControl`: profile/permit/record-cap validation.
- `advancePredationNight` runs in the Night pass.
- No product mapping to the dog in `speciesForLivestockProduct`.

## Not verified

- The sale-attempt rejection code (GD-F02) and the dog's cull/lifecycle row (GD-F03) - the relevant modules returned filesystem I/O errors repeatedly.
- Any runtime or economic outcome (no probe).
