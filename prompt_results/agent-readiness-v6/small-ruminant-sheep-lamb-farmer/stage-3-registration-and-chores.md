# Stage 3 — Registration and chores

Stage verdict: Partially functional — chore registration, paid performance, and due alerts are wired, but the Night pass that decays litter, expires brooders, and emits missed-chore notices has no live caller.

## Scope

`register_species_detail`, `perform_species_chore` for hoof/parasite checks and guardian-dog walks, `manage_livestock` feed/water/minerals, `husbandry_task`, and copper-safe mineral behavior.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Provider schema / fallback / aliases | chore id aliases in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `performSpeciesChore` validates species/kind, cash, and writes last-chore stamps + health delta | source-verified |
| Engine mutation | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#registerSpeciesDetail`, `#performSpeciesChore`, `#speciesChoreAlerts`; `src/farmbench/engine/care.ts#recordCareTask` | source-verified |
| Scheduler / Night caller | **none** for `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (only definition); `src/farmbench/engine/labor-system.ts#runNightDomainPasses` omits it | source-verified |
| Persisted state / invariants | `herd.speciesDetail` and care records; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `speciesChoreAlerts` in `src/farmbench/engine/observe-views.ts#buildObservationTail` and `get_species_status` | source-verified |
| Ledger / NAV / scoring | per-chore cost posts cash; health delta feeds herd value in scoring | source-verified |

## Positive path

`registerSpeciesDetail` initializes `speciesDetail` for a compatible herd; `performSpeciesChore` charges the published cost, stamps `lastChore*`, and applies the health delta; `speciesChoreAlerts` reports due work with `enablingTool: 'register_species_detail'` when needed.

## Negative / guard path

Incompatible species return `WRONG_SPECIES`; missing herd `UNKNOWN_HERD`; insufficient cash rejects; `walk_guardian_dogs` is gated to working-dog detail. Missed-chore notices from the Night pass never fire (F12-01).

## Source citations

- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#registerSpeciesDetail`, `#performSpeciesChore`, `#speciesChoreAlerts`, `#advanceSpeciesChoresNight`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`

## Findings

- **F12-01 (High)** — `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` is unwired; no Night caller produces missed-chore notices, litter decay, or brooder expiry. See findings-and-fixes.md.
