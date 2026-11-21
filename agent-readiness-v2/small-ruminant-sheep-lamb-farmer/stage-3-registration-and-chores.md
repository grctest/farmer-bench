# Stage 3 — Registration and chores: species detail, chores, feed/water care

## Intended behavior (design docs)

Poultry, small-ruminant and guardian-dog herds can opt into paid chores that change
real herd state: hoof checks, parasite checks and guardian-dog walks, with costs,
intervals and health effects published in `SPECIES_CHORES`
(`lat.md/livestock-systems.md#Species-specific husbandry`). `husbandry_task` records
duties of care (feed, water, bedding, vaccinate, deworm, foot_trim, shear, inspect,
vet, dispose) against care ledgers that feed welfare and health
(`lat.md/community-welfare.md#Animal care`, `lat.md/tool-plumbing.md#Livestock tools`).

## What works now

- `register_species_detail` → `registerSpeciesDetail`
  (`src/farmbench/engine/species-husbandry.ts:262-282`) maps `sheep` →
  `small_ruminant` via `detailKindFor` (`species-husbandry.ts:78-85`) and writes the
  optional `speciesDetail` seam.
- `perform_species_chore` → `performSpeciesChore` (`species-husbandry.ts:87-192`) is
  a genuine mutation: it species-gates (`species-husbandry.ts:101`), cash-gates,
  stamps `lastHoofCheckDay`/`lastParasiteCheckDay`, adjusts `healthPct`, and posts a
  `labor`/`cash` ledger entry. `speciesChoreAlerts` (`species-husbandry.ts:200-255`)
  derives due work from those stamps.
- `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:195-438`) is fully
  wired: care-task gate (`animal-care.ts:223-234`), cash gate (`animal-care.ts:236-242`),
  `payCost` ledger, `recordCareTask` (`animal-care.ts:249`) and returned care status.
  Care ledgers feed welfare scoring (`lat.md/livestock-systems.md#Welfare and husbandry`).

**Fixed-seed probe (seed 1):** on sheep herd H-002,
`register_species_detail` → `OK kind:'small_ruminant'`;
`perform_species_chore {choreId:'hoof_check'}` → `OK costCents 1600`;
`perform_species_chore {choreId:'parasite_check'}` → `OK costCents 1800`;
`get_species_status` then returns the real stamps
(`lastHoofCheckDay:2`, `lastParasiteCheckDay:2`) with `due:0`. A wrong-species
attempt on the opening layer herd correctly returns `WRONG_SPECIES`.

## What is broken or missing now

1. **`walk_guardian_dogs` remains unreachable (F7, S2).** It is gated on
   `detailKindFor(speciesId) === 'working_dog'`, satisfied only by `guardian_dog`/`dog`
   (`src/farmbench/engine/species-husbandry.ts:51-57,78-85`), but no such species
   exists in `src/farmbench/catalog/data/animals/animals.json`. Probe:
   `buy_livestock {species:'dog'}` → `UNKNOWN_SPECIES {speciesId:'dog'}`. The chore,
   its alert branch (`species-husbandry.ts:242-248`) and the `working_dog` kind are
   exercisable only via direct state mutation in unit tests. The guardian-dog
   *control* in `manage_predation` (stage 6) is a separate, abstract seam.
2. **Two non-equivalent "feed" surfaces (F10, S2).** `manage_livestock action:'feed'`
   (`src/farmbench/tools/livestock/registry-livestock.ts:214`, `feedLivestock`) moves
   an inventory lot into `herd.feedReserveKg` but does **not** call `recordCareTask`.
   `husbandry_task task:'feed'` records the care ledger (`animal-care.ts:249`) and a
   health delta but adds no feed. `careStatus` computes a neglect penalty from
   `daysSinceFed`/`daysSinceWater` (`src/farmbench/engine/care.ts:219-238`), so an
   agent that only fills reserves is still penalised on paper, and neither tool's
   result nor orientation explains the split. The same applies to water
   (`registry-livestock.ts:751`, `waterLivestock`).
3. **Chore costs are flat per herd, not per head**, while routine procedures scale
   with head (stage 4). `SPECIES_CHORES` never states the basis
   (`species-husbandry.ts:37-57`), so cash burn is hard to predict.
4. **Care-ledger history is capped** (`src/farmbench/engine/care.ts`), though the
   `last*` stamps persist; `get_herd_status detail` can show truncated history on a
   365-day run. Not a blocker.

## Exact fixes

- Add a buyable guardian-dog path (animals catalog row + `buyLivestock` support, or
  a `manage_predation action:'station_dog'` that creates the seam), then add a
   fixed-seed test proving `walk_guardian_dogs` mutates a real dog herd. Otherwise
  mark the chore `placeholder: true` so providers do not advertise it.
- Unify care recording: have `feedLivestock`/`waterLivestock` call
  `recordCareTask(...,'feed'|'water',...)` on success, or have `husbandry_task`
  also move inventory into `feedReserveKg`. Until then, name the split in both tool
  descriptions and in the `get_herd_status` payload (e.g. `careLedgerFed` vs
  `feedReserveKg`).
- Publish `costBasis: 'per_herd'|'per_head'` in `SPECIES_CHORES` and tool
  descriptions, and align with `ROUTINE_PROCEDURES`.
