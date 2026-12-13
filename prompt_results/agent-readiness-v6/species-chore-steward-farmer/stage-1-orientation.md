# Stage 1 - Orientation

Are eligible species, registration state, due chores, intervals, costs and health effects visible, and are guardian-dog herds reachable through public acquisition?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Species status | `get_species_status` (read-only, phase `*`) | `speciesHusbandryToolEntries` order 94.8 | inline | - | reads `speciesDetail`, contaminated egg lots | detail, due count, contaminated lots | none | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified |
| Herd status | `get_herd_status` | `foundation.ts` order 1 | herd view | - | reads species detail, health, care | detail fields | none | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified |
| Welfare | `get_welfare_report` | `animal-care.ts#animalCareToolEntries` order 91 | inline | - | reads welfare inputs | score and reasons | none | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Observation | `get_observation` | `observe.ts#observeToolEntries` order 0 | `buildObservation` | - | - | species chore alerts via `speciesChoreProjection` (cap 8) | none | `src/farmbench/engine/species-husbandry.ts#speciesChoreProjection`, `#MAX_SPECIES_CHORE_PROJECTION` | source-verified |
| Eligible species | - | `detailKindFor`: layer/broiler -> poultry; sheep/doe/goat -> small_ruminant; guardian_dog/dog -> working_dog | - | - | - | - | - | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (species kinds) | source-verified |
| Guardian-dog acquisition | `buy_livestock speciesId=guardian_dog` | catalog `guardian_dog` animal exists; `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP`; `buy_livestock` creates the herd | - | - | herd with `workingAnimal`, yard siting | siting alerts name repair/water/assign tools | purchase cost | `src/farmbench/catalog/data/animals/animals.json`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |

## Assessment

Everything needed before a chore is visible, and guardian dogs are reachable through the public purchase path (catalog species + capacity cap + herd creation), not merely a species mapping. No finding at this stage.
