# Stage 7 — Daily management chores

Verdict: partial. Evidence: source-verified.

`CARE_TASK_SPECS:54-135` covers generic feed, water, bedding, clean, inspect, vet, dispose; `ROUTINE_PROCEDURES:35-89` includes `tag_id` for broilers (`:61-69`) but no brooder/mortality procedure (`:28-33`). Species chores fill part of the gap: `check_brooder` (900¢/7 d), `manage_litter` (1400¢/14 d) in `species-husbandry.ts#SPECIES_CHORES:100-145`, exposed via `perform_species_chore` (`tools/registry/species-husbandry.ts:44`), claimable once per phase (`:56-65`), with Night decay/alerts (`:534-585`).

Missing: a dedicated `mortality_pickup` id (B-F4). A skipped chore leaves an observable due-work alert rather than silently applying gain; duplicate claims in the same phase are rejected.
