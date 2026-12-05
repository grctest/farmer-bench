# 02 Registration — Fully functional (source gates)

Evidence class: **source-verified**.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | file:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `register_species_detail` `herdId`|`herd_id`, M/A/E | order 94.6, livestock, one entry | `registerSpeciesDetail(state,herdId)` | sets `herd.speciesDetail={kind}`; free (no posting) | n/a | `SpeciesDetailState.kind` | alerts switch enablingTool from `register_species_detail` to `perform_species_chore choreId=…` once registered | none | `tools/registry/species-husbandry.ts:31-37`, `engine/species-husbandry.ts#registerSpeciesDetail:795` | Pass |
| implicit enable via chore | same registry | `performSpeciesChore` uses `detail = herd.speciesDetail ?? {kind}` and persists merged detail | creates seam on first chore | n/a | same | description states "Performing a chore also enables the seam" | chore cost posting (stage 03) | `engine/species-husbandry.ts:293,524-531` | Pass — documented behavior matches code |

Gates (**source-verified**): unknown herd → `UNKNOWN_HERD`; unmapped species (beef/dairy/swine/feedlot) → `WRONG_SPECIES`; repeat registration → `PRECONDITION_FAILED` with input state returned unchanged (registry wrapper returns `{state, code}` on `!ok`). Exactly one registry entry; phase M/A/E correct for interactive chores; no placeholder/shadow entry found in `speciesHusbandryToolEntries` (4 entries: register, perform, get_species_status, dispose_contaminated_eggs).

Schema note: handler accepts `herdId`/`herd_id` via `stringArgAny`; exported provider schema is fallback-derived and was not runtime-probed — alias parity at handler level is source-verified, provider-schema parity is **not re-probed**.
