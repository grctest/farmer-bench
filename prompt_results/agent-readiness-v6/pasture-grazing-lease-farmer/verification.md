# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/grazing.ts`: `PADDOCK_REST_DAYS_REQUIRED` (68), `RESIDUAL_MIN_CM` (70), `PARASITE_DECAY_PER_REST_DAY` (101), `grazePaddock` (256), `restPaddockGrowth` (335), `advancePaddocksNight` (388), `checkRotation` (512), `manureHandlingEconomics` (817).
- `src/farmbench/engine/housing-grazing.ts`: `AU_PER_HEAD_BY_SPECIES` (37), `pastureGrowthKgHa` (54), `grazingDaysAvailable` (74), `stockingDensityAuHa` (138), `overstockingConditionPenalty` (153), `overstockingMortalityUplift` (170).
- `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` (140-176) read in full.
- `src/farmbench/engine/housing.ts#establishPaddock` cap (549-552).
- Tool registrations: `housing.ts` (fence_check 1117, rotate_pasture 1129, check_rotation 1142, establish_paddock 1155, graze_paddock 1295, heat_paddock_water 1308, assign_pasture 1320), `field-work.ts#manage_pasture` (1507).
- Searches: `remove_paddock`/`retire_paddock` (none), `rest_paddock` (none).

## Evidence classes
- source-verified: all claims.
- historical: F1-F3 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
