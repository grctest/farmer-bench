# Stage 1 — Orientation

## Stage verdict

Partially functional. `get_species_status`, `get_herd_status`, `get_welfare_report` and `get_observation` are registered and disclose eligible species, registration state, due chores, costs/health effects and care status; guardian-dog herds are reachable through `buy_livestock` using the catalog `guardian_dog` animal (source-verified; runtime not re-probed).

## Scope

Verify eligible species, registration state, due chores, intervals, costs and health effects are visible, and prove guardian-dog herds are reachable through public acquisition/opening state rather than assuming the species mapping suffices.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_species_status` in `src/farmbench/tools/registry/species-husbandry.ts:58-83` (phase `*`, read-only); `get_herd_status` (`foundation.ts#foundationToolEntries`); `get_welfare_report` (`animal-care.ts:519`); `get_observation` (`observe.ts:259`). | source-verified |
| Provider schema / fallback / aliases | `get_species_status` generated fallback admits `herdId`/`herd_id`; `buy_livestock` admits `species`/`speciesId`, `head`/`headCount`. | source-verified |
| Dispatcher validation | `validateToolArgs`; read-only status paths do not mutate state. | source-verified |
| Handler | `getSpeciesStatus` projects `speciesDetail` plus `speciesChoreAlerts(state).length`; `get_herd_status.care` via `src/farmbench/engine/care.ts#careStatus`. | source-verified |
| Engine mutation | None for reads; `buyLivestock` creates a `guardian_dog` herd from `src/farmbench/catalog/data/animals/animals.json` id `guardian_dog`. | source-verified |
| Scheduler / Night caller | Due-work alerts projected by `src/farmbench/engine/observe-views.ts:1779`; Night effect helper is dead (SC-01). | source-verified |
| Persisted state / invariants | `herd.speciesDetail`, `herd.care`, `herd.predation`; `src/farmbench/engine/state/invariants-extra.ts:439-453` validates species detail. | source-verified |
| Observation | `get_observation` carries `speciesChoreAlerts` messages with interval, cost and `+health` (species-husbandry.ts:294-300). | source-verified |
| Ledger / NAV / scoring | Read-only; chores post labor/cash in stage 3 and herd value via `livestockNavValueCents`. | source-verified |

## Positive path

An agent sees a layer herd with `speciesDetail.kind='poultry'`, two due chores with cost/health text, and can buy a `guardian_dog` herd through `buy_livestock`.

## Negative / guard path

An unregistered compatible herd shows due chores with `enablingTool:'register_species_detail'`; an incompatible species is ignored by `speciesChoreAlerts`.

## Citations

`src/farmbench/tools/registry/species-husbandry.ts:58-83`; `src/farmbench/engine/species-husbandry.ts#detailKindFor` (:145-153), `#speciesChoreAlerts` (:267-304); `src/farmbench/engine/observe-views.ts:1779`; `src/farmbench/catalog/data/animals/animals.json` (`guardian_dog`).

## Stage findings

- No orientation wiring defect confirmed; guardian-dog reachability is verified from the catalog animal id and `buyLivestock` species lookup.
