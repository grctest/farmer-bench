# Stage 2 — Registration

## Stage verdict

Partially functional. `register_species_detail` is free, species-gated and rejects duplicates with `PRECONDITION_FAILED`; `perform_species_chore` also enables the seam implicitly, as documented (source-verified; runtime not re-probed).

## Scope

Trace `register_species_detail` with `herdId`/`herd_id`: free enrollment, species gates, repeat registration and the documented ability of `perform_species_chore` to enable the seam implicitly.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `register_species_detail` at `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` (order 94.6, phase `M/A/E`). | source-verified |
| Provider schema / fallback / aliases | Fallback admits `herdId`/`herd_id`; `TOOL_ARG_ALIASES` mirrors snake_case. | source-verified |
| Dispatcher validation | `validateToolArgs`; no cash check (registration is free). | source-verified |
| Handler | `registry/species-husbandry.ts:26-32` forwards `herdId` to `registerSpeciesDetail`. | source-verified |
| Engine mutation | `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail` (:307-326): species gate via `detailKindFor`, duplicate → `PRECONDITION_FAILED`, writes `speciesDetail:{kind}` with no ledger posting. | source-verified |
| Scheduler / Night caller | Registration is synchronous; Night pass is dead (SC-01). | source-verified |
| Persisted state / invariants | `SpeciesDetailState` on `HerdState`; `invariants-extra.ts:439-453` validates kind/fields. | source-verified |
| Observation | `get_species_status` now lists the herd; due alerts drop the `register_species_detail` hint. | source-verified |
| Ledger / NAV / scoring | No posting; herd value unchanged. | source-verified |

## Positive path

A layer herd is registered for 0 cents; a second registration returns `PRECONDITION_FAILED` without changing state.

## Negative / guard path

Unknown herd → `UNKNOWN_HERD`; incompatible species (e.g., dairy cow) → `WRONG_SPECIES`; a chore on an unregistered compatible herd still succeeds by implicitly creating `speciesDetail`.

## Citations

`src/farmbench/tools/registry/species-husbandry.ts:16-34`; `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail`, `#detailKindFor`, `#performSpeciesChore` (:173,220-230).

## Stage findings

- No registration defect confirmed.
