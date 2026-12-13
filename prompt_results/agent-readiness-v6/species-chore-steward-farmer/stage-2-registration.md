# Stage 2 - Registration

Does `register_species_detail herdId` enroll for free, gate by species, return `PRECONDITION_FAILED` on repeat, and can `perform_species_chore` enable the seam implicitly?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `register_species_detail herdId/herd_id` | `speciesHusbandryToolEntries` order 94.6, livestock domain, phase `M/A/E` | - | - | - | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified |
| Free | - | no ledger entry | - | - | no cash | same | source-verified |
| Species gate | - | `detailKindFor(speciesId)` null -> `WRONG_SPECIES` | - | code | - | `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail` | source-verified |
| Unknown herd | - | `UNKNOWN_HERD` | - | code | - | same | source-verified |
| Repeat | - | `speciesDetail !== undefined` -> `PRECONDITION_FAILED` | - | code | - | same | source-verified |
| Implicit enable | `perform_species_chore` | `const detail = herd.speciesDetail ?? { kind }` and the final herd always writes `speciesDetail` | `herd.speciesDetail` | - | chore cost | `#performSpeciesChore` | source-verified |

## Assessment

Registration matches the documented contract exactly: free, species-gated, idempotent-by-rejection, and implicitly created by the first chore. No finding at this stage.
