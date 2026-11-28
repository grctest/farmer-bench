# Stage 7 — Daily management chores

Verdict: works. Evidence: source-verified.

`CARE_TASK_SPECS` (`care.ts:54-135`) includes feed, water, bedding, clean, inspect, vet, dispose with hours/costs/health deltas and duty ids; `ROUTINE_PROCEDURES` (`routine-husbandry.ts:35-89`) includes `tag_id` for layers. Specialized poultry chores are `species-husbandry.ts#SPECIES_CHORES:100-145`: `check_brooder` (900¢/7 d), `manage_litter` (1400¢/14 d), `collect_eggs` (700¢/1 d), each claimable once per phase via the day stamp guard (`species-husbandry.ts:56-65`) and exposed through `perform_species_chore` (`tools/registry/species-husbandry.ts:44`).

Night drivers: `advanceSpeciesChoresNight:534` decays litter 2 points/night and docks health below 40%; `labor-system` runs hatchery/layer-program passes. A skipped or blocked chore leaves an observable due-work alert (`speciesChoreAlerts`) rather than silently applying a benefit; a duplicate claim in the same phase is rejected. The stale "no egg-collection routine" finding is fixed.
