# 07_missing — Gap audit: livestock feeding, water & housing

Companion to `07_livestock_feeding_water_housing.md`. Same method and verdict
scale as `01_missing_soil_tillage_field_prep.md`.

All other gaps from this audit are integrated (multi-input ration completeness
curves, feed hazards and abrupt-transition scours, bunk-space crowding,
trough/flow water sizing with freeze discipline, thermal micro-environments,
night-check/lambing-watch delegation via `assign_task` — see CHANGELOG
Unreleased). Only the items below remain open.

## Partially supported

- **Forage chain without phase rations.** `manage_pasture` assign/status/cut
  hay|silage exists, but broilers eat `layer-ration` — no starter/grower/
  finisher SKUs (`tools/registry/field-work.ts`,
  `catalog …/animals.json`). The phase-change timing skill is untestable.
- **Minerals without toxicity.** `supplement_minerals` drains daily with
  `deficiencyFlags`, but no cattle-mineral→sheep copper-toxicity check
  (`tools/registry-livestock-followups.ts`,
  `engine/livestock.ts`). Half the mineral skill (deficiency) works;
  the lethal half does not.
- **Shearing committable, unrewarded.** `husbandry_task shear` costs $20 with
  `healthDelta: 0` and no wool-yield or heat/flystrike effect in the tick
  (`engine/care.ts`). Shearing before heat is roleplay.
