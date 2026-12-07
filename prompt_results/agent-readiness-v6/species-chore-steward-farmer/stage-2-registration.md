# Stage 2 - Registration

Goal: trace `register_species_detail` and confirm free enrollment, species
gates, repeat-registration rejection and implicit enabling by a chore.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | One registry entry, phase `M/A/E`, livestock domain (`src/farmbench/tools/registry/species-husbandry.ts:22-39`) |
| Reachable | Pass | Free (no cash check), any compatible herd |
| Executed | Pass | Handler calls `registerSpeciesDetail` and returns its code (`:31-37`) |
| Effective | Pass | Writes `herd.speciesDetail = { kind }` (`species-husbandry.ts:811-813`) |
| Observable/recoverable | Pass | Repeat returns `PRECONDITION_FAILED`; unknown herd `UNKNOWN_HERD`; wrong species `WRONG_SPECIES` (`:805-810`) |
| Settled/durable | Pass | Persisted on `HerdState.speciesDetail` |
| Repeatable/economical | Pass | Free and idempotent-by-rejection |

## Trace

- Tool/schema: `register_species_detail`, args `herdId`/`herd_id`
  (`species-husbandry.ts:32`).
- Handler: `registerSpeciesDetail(state, herdId)` (`:33`).
- Engine mutation: maps `detailKindFor(herd.speciesId)` to
  `poultry`/`small_ruminant`/`working_dog` (`:265-272`, `:806-813`).
- Persisted state: `speciesDetail.kind`.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail`,
  `#detailKindFor`.
- Evidence class: source-verified.

## Implicit enabling

`performSpeciesChore` falls back to `const detail = herd.speciesDetail ?? { kind }`
and always writes the merged detail back with `lastChoreId`/phase stamps
(`species-husbandry.ts:293`, `:524-531`). So a chore on an unregistered herd
registers the seam implicitly, matching the tool description.
