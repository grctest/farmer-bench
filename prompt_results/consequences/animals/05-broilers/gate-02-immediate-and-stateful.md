# Gate 2 - Immediate and stateful

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `buy_livestock`; `manage_livestock action=feed` (`components`, `quantityKg`, `inventoryLotId`, `transitionDays`, `bunkCmPerHead`); `action=water` (`quantityL`, `waterAction`, `troughSpaces`, `flowLpm`); `action=microclimate` (`brooderTempC`, `airflowHours`, `creepZoneWarmed`, `predatorProofed`); `perform_species_chore` (`check_brooder`, `manage_litter`, `mortality_pickup`); `manage_poultry action=place` |
| Registration/availability predicate | Livestock domain present (opening `H-001`); `perform_species_chore` requires `stockOperatorQualified(state, operatorId)` (`src/farmbench/engine/routine-husbandry.ts#stockOperatorQualified`) |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, `#waterLivestock`, `#microclimateLivestock`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` |
| Engine mutation | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` -> `herdDiscipline` -> `settleMortality` -> `updateLivestock`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `#advanceSpeciesChoresNight`; `src/farmbench/engine/poultry.ts#placeChicks` |
| Scheduler/Night caller | Daily livestock system (`src/farmbench/engine/systems.ts` -> `createLivestockSystem`), Night pass in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | `HerdState.healthPct`, `feedReserveKg`/`feedReserveValueCents`, `waterReserveL`, `waterQuality`, `feedLot.components`/`lastRationChange*`, `brooderTempC`, `ventilationAirflowHours`, `speciesDetail.litterConditionPct`/`brooderTempC`/`lastChore*`, `avgWeightKg`, `conditionScore`, `tickMortalityDebt`, `tickConditionOffset`, `disease`, `clinicalSick`, `poultryCycle.batches[].birdCount` |
| Observation/alert | `HUSBANDRY_DISCIPLINE` notices (`livestock-tick.ts` ~989); `SPECIES_CHORE_MISSED`; `speciesChoreAlerts`; `careStatus`; `get_species_status` returns `speciesDetail`; `HERD_INFECTION`/`HERD_PREVALENCE` |
| Recovery action | Correct the ration (`feed`), refill water, adjust brooder/ventilation, perform chores, treat |
| Buyer/disposal gate | Sale gate reads the resulting `healthPct`, `clinicalSick`, withdrawal and quarantine |
| Ledger/NAV settlement | Health and head changes settle through `settleMortality` and `settleHerdBookValue` (`src/farmbench/engine/livestock.ts#settleHerdBookValue`) -> mortality write-off ledger entry; NAV reads herd value |
| Exact source symbol | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, `#conditionDrift` |
| Evidence class | source-verified |

What changes on the first trigger:

- Feeding a phase-wrong ration writes `feedLot.components` and (on an abrupt switch) `lastRationChange*`; the same Night `herdDiscipline` multiplies gain by `0.6` (phase miss) and/or `evaluateRation(...).outputMultiplier` (`0.7` substitute-only, `0.45` missing), and applies `0.6` health/day for seven days (`rationSwitchPenalty`).
- A water shortfall moves `waterSufficiency` below 1 in `herdSufficiency`, which feeds `dailyMortality` (thirst adds up to `0.035` rate) and `conditionDrift` (water shortfall erodes condition and health).
- A brooder chore stamp writes `brooderTempC`; the Night discipline then reads `assessBrooder` and can debit health and remove head.
- `place` writes `herd.head`, `daysSinceBirth` and `avgWeightKg` in one step.

All of these are persisted fields, not notices, so the first material effect is stateful.

Result: **PASS**.
