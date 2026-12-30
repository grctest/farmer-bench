# Stage 1 — Orientation

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Gate-by-gate trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation / read | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_species_status` (`*`, read-only) | `registry/species-husbandry.ts:81-108`, registered at `tools/registry.ts:186`; action `get_species_status`; no `available` / `prerequisite` filter | inline handler | reads `state.livestock` filtered to `speciesDetail !== undefined`; calls `speciesChoreAlerts`, `contaminatedEggLots` | returns `herds`, `due` count, `contaminatedEggLots` | source-verified |
| Exposed | `get_herd_status` | `tools/registry/animal-care.ts#animalCareToolEntries` (not a species-chore entry) | `herdDetailView` | reads `careStatus(herd, clock)` (`care.ts:399`) | `get_herd_status` publishes `hasLedger`, `neglected`, `reasons` | source-verified |
| Exposed | `get_welfare_report` | `tools/registry/observability.ts` (not a species-chore entry) | `herdWelfare` | reads `careStatus` at `livestock-welfare.ts:166-170` and `daysSinceBedding` at `:147` | welfare bedding/care score | source-verified |
| Exposed / read | `get_observation` | `buildObservation` (`observe.ts:5509`) | `alertFanIn` at `observe-views.ts:7617`; `speciesChoreView` at `observe-views.ts:8845-8848` | reads `speciesChoreAlerts` and `speciesChoreProjection` | `observation.alerts` plus `speciesChoreView { due, chores }` | source-verified |
| Eligible species | layer/broiler → poultry; sheep/doe/goat → small_ruminant; guardian_dog/dog → working_dog | `detailKindFor` (`species-husbandry.ts:270-278`) | n/a | n/a | `speciesId` returned by `get_species_status` | source-verified |
| Reachable opening state | opening `H-001` layer herd | `scenario.ts:205-219` | n/a | `speciesDetail` is `undefined` on the opening herd | none until a chore/registration runs | source-verified |
| Reachable acquisition | `buy_livestock` species `guardian_dog` | `registry-livestock-sales.ts:1943-2060`; `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP (4)` (`:1775`, `livestock-constants.ts:59`) | `buyLivestock` | stamps `workingAnimal: true` and `yardSiting { secured, sheltered, water }` (`:2352-2360`) | `get_herd_status` / `get_observation` | source-verified |
| Reachable acquisition | `buy_livestock` species `sheep` / `broiler` | same handler; housing cap per species | `buyLivestock` | creates a herd with species id | same | source-verified |

## Checks

- **Due chores, intervals, costs and health effects are visible.** `speciesChoreAlerts` (`species-husbandry.ts:669-782`) emits one due row per species-compatible chore with message, `choreId`, `herdId`, `dueDay`, cost, health delta and an `enablingTool` (`perform_species_chore choreId=…` or `register_species_detail` when unregistered). It also surfaces pen-cleaning overdue (`care.ts:314-320`) and neglect (`herdIsNeglected`) rows. **Source-verified.**
- **Guardian-dog herds are reachable through a public acquisition path, not just the species map.** `buy_livestock` accepts `speciesId: 'guardian_dog'` (catalogue id present at `catalog/schemas.ts:327`), caps it at `WORKING_DOG_CAP = 4`, and stamps `yardSiting` from the purchase contract (`registry-livestock-sales.ts:2352-2360`). The opening scenario has no dog herd, so a dog must be bought. **Source-verified.**
- **There is no `get_species_status` list of due chores.** `due` is only `speciesChoreAlerts(state).length` (`registry/species-husbandry.ts:101`), and that count also includes pen-cleaning and neglect rows that are not species chores. The agent must read `get_observation.speciesChoreView.chores` or the raw `alerts` array to see which chore is due. **SC-10 (Low).**
- **Opening herd cannot collect eggs through the chore seam.** `H-001` has no `poultryCycle`, so `layerProductionFactor` returns `layingHead: 0` (`poultry.ts:722-750`) and `collect_eggs` returns `PRECONDITION_FAILED` with `reason: 'no active laying batch'` (`species-husbandry.ts:361-369`). The same herd still accrues `productUnits` through the fallback `productUnitsPerHead` path (`livestock-tick-helpers.ts:562-573`), and `manage_livestock action=collect` does collect those eggs. The recovery is `manage_poultry action=register`, which seeds a back-dated laying batch (`poultry.ts:158-212`). **SC-09 (Medium).**
- **Live health effects of the opening herd.** On the opening herd `daysSinceBirth: 126`, so the brooder-temp discipline read (`livestock-husbandry.ts:443-460`, gated on `daysSinceBirth <= 21`) is inactive; the litter path is active. **Source-verified.**
- **Status read is not domain-gated.** `get_species_status`, `perform_species_chore` and `register_species_detail` carry no `prerequisite`/`available` predicate (`registry/species-husbandry.ts`), so they are visible on a crop-only farm and answer `UNKNOWN_HERD`/`WRONG_SPECIES`. This is a cosmetic exposure issue, not a blocker. **Source-verified.**

## Stage verdict

The orientation surface is complete and state-derived: eligible species, costs, intervals, health deltas, due rows and duty-of-care reads are all published. Two defects block the persona's daily loop from the canonical opening state: the layer flock has no poultry batch, so the egg chore refuses while the generic collect path succeeds (SC-09); and the due-chore list is exposed only as a count in `get_species_status` and as a capped projection in observation (SC-10).
