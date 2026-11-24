# Stage 2 — Registration (v4)

**Intended behavior (lat.md).** Enabling the optional species-detail seam should be safe, discoverable and species-gated (`lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`).

**Works now.** `registerSpeciesDetail` (`src/farmbench/engine/species-husbandry.ts:268-282`) resolves the species kind via `detailKindFor`, rejects ineligible species with `WRONG_SPECIES`, and writes `speciesDetail`. The seed-1 probe registered a layer herd OK. `get_species_status` is read-only.

**Broken / missing (SC-07).** The tool description says "Free and idempotent-safe" (`src/farmbench/tools/registry/species-husbandry.ts:24-25`) but a repeat returns `PRECONDITION_FAILED` (`species-husbandry.ts:276-278`). Conversely `performSpeciesChore` silently auto-creates `speciesDetail` (`:105`), so registration is both stricter and weaker than advertised.

**Exact fixes.** Return OK with `alreadyRegistered: true` for a matching kind, or fix the description; if chores require registration, return `REGISTER_FIRST` with an enabling hint instead of auto-creating.
