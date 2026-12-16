# Verification - sheep

## Checked

- Source-first document read.
- Current source: `animals.json` sheep row, herd caps/min, `SPECIES_RATIONS.sheep` (required/substitutes/forbidden), copper constants and tolerance in `livestock-nutrition.ts`, `BREEDING_WINDOWS`, growth curves and calibrated baselines, `woolLastShearYearIndex` paths, `drenchEfficacy`, `cullClassForHerd`, sale gate.

## Not checked

- No test/provider/dispatcher probe. Copper mortality, wool clip realized price, lamb grade and second-shear refusal at runtime are unproven.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
