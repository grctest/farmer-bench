# Stage 3 — Registration and chores

## Intended behaviour

The agent registers species detail on the flock, then runs paid, species-gated
chores (hoof checks, parasite checks, guardian-dog walks) and provides feed/water
through both the physical-reserve tools and the care-ledger tools. Design intent:
- `lat.md/livestock-systems.md#Species-specific husbandry` —
  `registerSpeciesDetail` enables the optional seam with a species gate;
  `performSpeciesChore` charges labour and updates check stamps/health;
  `speciesChoreAlerts` drives due work.
- `lat.md/community-welfare.md#Animal care` — care tasks are recorded, aged and
  checked against welfare expectations.
- `lat.md/nutrient-herd-detail.md#Reserves and mortality` — feed/water reserves,
  quality and daily mortality determine survival under shortage.

## What works now (verified)

- **F7 FIXED.** Seed-1 probe: `buy_livestock {species:'dog',head:2}` → `OK H-003`;
  `register_species_detail H-003` → `OK`; `perform_species_chore
  {herdId:H-003,choreId:'walk_guardian_dogs'}` → `OK, costCents 800`, with
  `lastGuardianWalkDay` stamped. `detailKindFor` maps `guardian_dog`/`dog` to
  `working_dog` (`src/farmbench/engine/species-husbandry.ts:78-85`), and the same
  chore on the sheep herd correctly returns `WRONG_SPECIES`.
- Sheep hoof check and parasite check mutate real state: seed-1 probe returned
  `OK costCents 1600` and `OK costCents 1800`; `get_species_status` then showed
  `lastHoofCheckDay` and `lastParasiteCheckDay`.
- `performSpeciesChore` posts a real labour/cash ledger entry and raises
  `healthPct` by `profile.healthDelta`
  (`src/farmbench/engine/species-husbandry.ts:149-191`).
- **F10 largely FIXED:** `feedLivestock` and `waterLivestock` now call
  `recordCareTask` on success (`src/farmbench/tools/livestock/registry-livestock.ts:494,1167`),
  closing the original "physical feed never records care" gap.
- `husbandry_task feed/water` records care and applies a small health delta
  (`src/farmbench/tools/registry/animal-care.ts:251`, `src/farmbench/engine/care.ts:43-98`).

## What is broken or missing now

- **N3 (S2, NEW):** the two care surfaces still have different effects.
  `husbandry_task feed` records a care task and health delta but moves **no**
  inventory into `feedReserveKg`; only `manage_livestock action:'feed'` with an
  explicit `inventoryLotId` and `quantityKg` fills the physical reserve. Seed-1
  probe: calling `husbandry_task feed` daily did not stop a 20-head flock from
  dying out by day 6; calling `manage_livestock feed` with the right lot id kept
  a remaining flock alive with `feedReserveKg 60`. An agent trusting the care-due
  alerts (stage 1) takes the starve path.
- **F11 (S3, still-open):** `get_species_status` returns a bare `due` count and
  species-chore alerts carry no `enablingTool` (see stage 1).
- Chore costs are per action, not per head (`SPECIES_CHORES` costs 800–1800¢),
  while the health delta is a flat few points regardless of flock size; this is a
  mild calibration asymmetry, not a blocker.

## Exact fixes

1. For N3, make `husbandry_task feed`/`water` also move a standard ration from
   inventory (or explicitly mark those care tasks as "inspection only" in their
   labels and add a `feedReserveRationale` field to `get_herd_status`). Better:
   have both paths share one `applyFeedAndCare` engine helper.
2. Reduce the shortfall mortality rate in `src/farmbench/engine/livestock.ts:228-236`
   or scale it by the per-tick fraction so a one-day delivery lag is survivable;
   see `findings-and-fixes.md` N3.
3. Return the real due-alert objects from `get_species_status` and attach
   `enablingTool` to each chore alert.
