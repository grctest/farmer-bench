# Findings and fixes — small ruminant (source-verified)

## F12-02 Medium — husbandry_task shear does not stamp care → no shear relief (RESIDUAL, partially fixed)
- Evidence: `shear_wool`→`shearWool` (animal-enterprises.ts:290) calls
  `recordCareTask(state,herdId,'shear',clock)` which sets
  care.lastShearYearIndex/Day (care.ts:573-577) read by
  `shearReliefActive` (livestock-husbandry.ts:1828). But
  `husbandry_task shear` (tools/registry/animal-care.ts:577-616) mints wool,
  sets woolLastShearYearIndex/productUnits only — no recordCareTask call.
  Prompt note "shearWool sets woolLastShearYearIndex but not care fields" is
  stale for shearWool itself, accurate for the husbandry_task path.
- Fix: in animal-care.ts shear branch, route through `recordCareTask(next,
  herdId,'shear',state.clock)` (or call shearWool and merge productUnits),
  and unify yield to WOOL_KG_PER_HEAD conversion (single authority).
- Positive (proposed): shear via husbandry_task → care.lastShear* set,
  shearReliefActive true within window, flystrike/heat credit in tick.
- Negative (proposed): second shear same year via either tool →
  ALREADY_SHEARED/no second lot; wool qty identical across both tools.

## F12-01 Medium (historical) — species-chore Night wiring — VERIFIED FIXED
- `advanceSpeciesChoresNight` called labor-system.ts:845 on owner-only
  (:932) and hired (:1425) Night paths. Keep regression:
  Positive: registered sheep herd ages chores at Night (due alerts appear).
  Negative: unregistered herd unchanged (no phantom chores).

## F12-03 Low — perform_species_chore description omits repair_yard/water_yard
- Evidence: registry description (species-husbandry.ts:48) lists 7 chores;
  SPECIES_CHORES (engine:220,227) also has repair_yard, water_yard.
- Fix: add both ids to description (and generated schema keys if missing).
- Positive/Negative (proposed): walk/repair/water on dog herd OK; repair_yard
  on sheep → WRONG_SPECIES.

## F12-04 Low — get_species_status hides unregistered herds
- Evidence: filter speciesDetail!==undefined (registry:95).
- Fix: include unregistered sheep/dog herds with `registered:false,
  enablingTool:'register_species_detail'`.
- Positive/Negative (proposed): bought sheep appears unregistered; after
  register, due chores listed.
