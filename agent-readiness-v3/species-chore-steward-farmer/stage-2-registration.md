# Stage 2 — Registration

## Intended behavior

Registration is the optional per-herd seam that turns an ordinary herd into one that can run species chores. `[[livestock-systems#Species-specific husbandry]]` states that `[[src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail]]` "enables the optional herd seam with a species gate"; `[[state-seams#Herds, community, and compliance]]` records `SpeciesDetailState` on the herd seam. `[[tool-catalog#Crop and animal expansion]]` lists the `speciesHusbandryToolEntries` group. The gate is meant to keep poultry chores off small ruminants and dogs and vice versa.

## What works now

- `register_species_detail` is registered in phase `M/A/E`, takes `herdId`/`herd_id` via the fallback schema, and calls `[[src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail]]`, which writes a minimal `{ kind }` detail onto the herd (`src/farmbench/tools/registry/species-husbandry.ts:16-34`, `src/farmbench/engine/species-husbandry.ts:262-282`). Seed-1 probe: `register_species_detail H-001` returns `OK`, detail becomes `{ kind: 'poultry' }`.
- Species gating works. `detailKindFor` maps `layer`/`broiler` → `poultry`, `sheep`/`doe`/`goat` → `small_ruminant`, `guardian_dog`/`dog` → `working_dog` (`src/farmbench/engine/species-husbandry.ts:77-85`), and registration rejects unknown species with `WRONG_SPECIES`.
- All three detail kinds are reachable through public tools. Seed-1 probes bought a guardian-dog herd (`buy_livestock speciesId=guardian_dog`, 2 head, 80,000 cents; then `dog`, 1 head) and a sheep herd (`speciesId=sheep`, 10 head) and registered both successfully. `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId]]` maps `dog` → `guardian_dog` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:785-786`).
- The gate is enforced at chore time too: `hoof_check` on the layer herd and `check_brooder` on the sheep/dog herds both return `WRONG_SPECIES` (`src/farmbench/engine/species-husbandry.ts:101-104`).

## What is broken or missing now

- **"Free and idempotent-safe" is inaccurate.** The tool description (`src/farmbench/tools/registry/species-husbandry.ts:24-25`) promises idempotent safety, but a second `register_species_detail` returns `PRECONDITION_FAILED` (`src/farmbench/engine/species-husbandry.ts:276-278`); the seed-1 probe confirmed this. An agent that retries after an ambiguous network result treats a harmless repeat as a failure.
- **Registration is not actually required.** `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` uses `const detail = herd.speciesDetail ?? { kind }` and then writes `speciesDetail: { ...detail, ...patch, ... }` (`src/farmbench/engine/species-husbandry.ts:105,149-158`). Performing any chore on an unregistered eligible herd silently creates the seam, so stage 2 is skippable and the "enabling" step has no real gating force.
- **No eligibility feedback on rejection.** `WRONG_SPECIES` tells the agent only that a herd is incompatible; it does not list which species/detail kinds are supported, so a persona that tries `doe` or `guardian_dog` blindly has no discovery path beyond tool prose.

## Fixes

1. Make `[[src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail]]` idempotent: when `herd.speciesDetail` already exists and its `kind` matches `detailKindFor`, return `{ ok: true, state }` (optionally with `alreadyRegistered: true`); keep `PRECONDITION_FAILED` only for a kind mismatch. Alternatively correct the tool description to say "errors on repeat".
2. Decide the seam contract explicitly: either require `herd.speciesDetail !== undefined` in `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` with a `REGISTER_FIRST` code (and an enabling-tool hint), or document auto-registration in `[[livestock-systems#Species-specific husbandry]]` and drop the separate registration stage from the advertised flow.
3. Include the supported species list in `WRONG_SPECIES` result data, mirroring the way `manage_predation` publishes its valid `controlId` values in the tool description.
