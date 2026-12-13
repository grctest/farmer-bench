# Stage 5 - Alerts and Night effects

Do `speciesChoreAlerts`, `get_species_status` and `get_observation` agree, and do `advanceSpeciesChoresNight` litter decay, brooder expiry, missed-chore notices and neglect penalties actually run for owner-only and hired-crew farms?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Surface | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Alerts | `speciesChoreAlerts` | due chores by interval, missed at 2x interval, neglect, yard siting, pen cleaning | - | entries carry `enablingTool`, `choreId`, `dueDay` | - | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` | source-verified |
| Status | `get_species_status` | detail rows + `due` count + contaminated lots | - | read-only | - | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified |
| Observation | `get_observation` | `speciesChoreProjection` (cap 8, only chore alerts) | - | bounded projection | - | `#speciesChoreProjection`, `#MAX_SPECIES_CHORE_PROJECTION` | source-verified |
| Night pass | `advanceSpeciesChoresNight` | litter decay + low-litter health penalty; brooder expiry and range penalty; missed-chore notices; egg cold-chain grade stepping | `speciesDetail`, `healthPct`, `inventory.grade`, `notices` | notices `SPECIES_CHORE_MISSED`, `EGG_COLD_CHAIN`, `EGG_STALE` | - | `#advanceSpeciesChoresNight` | source-verified |
| Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` line 561 | runs inside the labor system for every farm (owner-only and hired crew) | - | - | - | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Neglect | `herdIsNeglected` | care/feed/water based | `herd.care` | neglect alert | - | `src/farmbench/engine/care.ts#herdIsNeglected` | source-verified |

## Findings

- **F4 (Low): the egg cold-chain warm branch is mostly unreachable.** `advanceSpeciesChoresNight` reads `stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C`, but egg lots are minted with only `storedYearIndex`/`storedDay` (`performSpeciesChore`), so an unplaced egg lot always counts as safely cool; the 7/14-day warm haircut fires only after a storage placement stamps a temperature. Fix: stamp the egg holding temperature at collection (from the cooler/tank state) or drop the warm branch.
- Correct: the Night pass is live for all farms, decays litter, expires brooder settings, emits missed-chore notices and steps egg grades down (never up).
- F2 (interval not enforced at execution) is recorded in stage 3.
