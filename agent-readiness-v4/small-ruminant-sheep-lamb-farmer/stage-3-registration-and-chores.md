# Stage 3 — Registration and chores (v4)

**Works.** `register_species_detail` and `perform_species_chore` (hoof_check, parasite_check, walk_guardian_dogs, litter) are reachable with real costs/intervals (`src/farmbench/engine/species-husbandry.ts#speciesHusbandryToolEntries`). Guardian dogs work: `guardian_dog` is a catalog row, `canonicalSpeciesId('dog')` maps it, and the chore returns `WRONG_SPECIES` on a sheep herd (F7 FIXED). `manage_livestock` feed/water now record care on success (`src/farmbench/tools/livestock/registry-livestock.ts:494,1167`, F10 FIXED).

**Caveat.** Care-only feed/water moves no physical reserve, so a flock tended exclusively through those tools still starves (the deeper trap is N3). Source-verified, runtime not re-probed.
