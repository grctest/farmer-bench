# Stage 5 — Straw fate

Bale/chop/graze records per field must change residue and nutrient accounting.

## Intended behavior

`lat.md/crop-operations#Harvest logistics` claims per-field straw fate feeds residue and nutrient accounting.

## What works now (source-verified)

- `manage_harvest action=straw` records `field.strawFate` and `get_field_status`-style reads return it (`src/farmbench/tools/registry/harvest-logistics.ts:97-101`).

## What is broken or missing now

- **HL-4:** `strawFate` has no consumer in `src/farmbench/engine` (grep-verified; writer at `harvest-logistics.ts:188` only). No residue, soil or nutrient accounting changes with the chosen fate.

## Exact fixes

1. Consume `strawFate` in `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` or `crop-nutrients.ts#settleCropNutrientsAtHarvest` with bounded, neutral-when-absent fate factors routed through `soil.ts#applyNutrientFlux`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
