# Verification - broiler

## Checked

- Full source-first document read (all non-test `lat.md/*.md`, root README, CHANGELOG).
- Current source read for: `animals.json` broiler row, `HERD_CAPACITY_CAPS`/`HERD_MIN_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `SPECIES_RATIONS`, `BROILER_PHASES`/`broilerPhaseForAge`, `SPECIES_GROWTH_CURVES.broiler`, `SPECIES_LIFECYCLE_BASELINES.broiler`, `POULTRY_HPAI_ANNUAL_RISK`, `poultry.ts` constants, `meatChickenGrade`, `enterpriseDailyOutput`, `cullClassForHerd`, `HOUSING_GUIDE_MATRIX`, `SPECIES_CHORES`.

## Not checked

- No runtime, no dispatcher probe, no test run (rules).
- Prices at each grade, HPAI indemnity, and second-batch durability remain unproven.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
