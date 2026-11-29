# Stage 3 — Registration and chores

`register_species_detail`, `perform_species_chore` (hoof/parasite, guardian-dog walks), `manage_livestock feed/water/minerals` and `husbandry_task` are live with paid intervals, care stamps and a Night caller; copper-safe minerals are state-derived. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `speciesHusbandryToolEntries` + `animalCareToolEntries` |
| Reachable | Pass | registered species detail; paid intervals; compatible herds |
| Executed | Pass | `registerSpeciesDetail`, `performSpeciesChore` write care/health effects |
| Effective | Pass | `recordCareTask` stamps care; `advanceSpeciesChoresNight` decays missed chores |
| Observable | Pass | `speciesChoreAlerts` name enabling tools |
| Settled/durable | Pass | care records bounded and persisted; Night caller live (F12-01 fixed) |
| Repeatable | Pass | paid intervals and duplicate guards |

## Complete trace

- **Public tool / schema:** `register_species_detail`, `perform_species_chore` (chore ids from `SPECIES_CHORES`), `manage_livestock`, `husbandry_task`.
- **Registration / predicate:** `tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` → `TOOL_REGISTRY`; species/compatibility gates.
- **Handler:** `engine/species-husbandry.ts#registerSpeciesDetail`, `#performSpeciesChore`; `engine/care.ts#recordCareTask:368`.
- **Engine mutation:** `SPECIES_CHORES` drives exact ids/paid intervals; care stamps written at care.ts:393-421; `advanceSpeciesChoresNight` handles missed chores/litter decay.
- **Scheduler / Night:** `labor-system.ts:701` calls `advanceSpeciesChoresNight` (F12-01 fixed).
- **Persisted state / invariants:** care records, herd detail; `assertLivestock`.
- **Observation / alert:** `speciesChoreAlerts` names enabling tools.
- **Ledger / NAV:** chore wages/fees posted once.
- **Source symbols:** `engine/species-husbandry.ts#SPECIES_CHORES/#registerSpeciesDetail/#performSpeciesChore/#advanceSpeciesChoresNight/#speciesChoreAlerts`; `engine/care.ts#recordCareTask`.
- **Evidence class:** source-verified.
