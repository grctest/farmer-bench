# Gate 1 - Triggerable and reachable

Public buy/chore/assign/predation/Night paths must reach every care, fatigue, injury, yard,
assignment and death case.

| Trace item | Evidence |
|---|---|
| Public tools | `buy_livestock` (registry-livestock-sales.ts), `perform_species_chore` (tools/registry/species-husbandry.ts:43), `register_species_detail`, `manage_predation action=assign_guardian` (tools/registry/predation.ts:50), `get_herd_status`, `get_owner_status`. |
| Availability predicate | Working-dog chores require `detailKindFor(speciesId)==='working_dog'` (species-husbandry.ts:270) and a `speciesDetail` (or `register_species_detail`). |
| Handler | `performSpeciesChore` (species-husbandry.ts:275), `assignGuardian` (predation.ts:304), `buy_livestock` sales handler (registry-livestock-sales.ts:2079). |
| Engine mutation | `yardSiting`, `speciesDetail.lastGuardianWalk*`, `predation.guardianWalk*`, `predation.guardianHerdIds`, `healthPct`, `head`. |
| Scheduler/Night | `advancePredationNight` (predation.ts:666); `advanceSpeciesChoresNight` (species-husbandry.ts:928); mortality stamp clearing in livestock-tick.ts:1781-1788. |
| Persisted state / invariants | `HerdState.yardSiting` (herd-state.ts:242), `HerdPredationState.guardianHerdIds` (herd-state.ts:390); `assertPredationState` (invariants-livestock.ts:181). |
| Observation | `speciesChoreAlerts` yard-siting alert (species-husbandry.ts:704-731), `predationAlerts`, `predationRiskView`. |

## Verdict: Partially functional
Buy, walk, assign and Night paths are reachable. **Reachability defect:** a dog bought with
`housing: 'range'` and no housing structure is initialised with `yardSiting.secured = false`
(registry-livestock-sales.ts:2082-2086). `repair_yard` refuses without confined housing or a
structure (species-husbandry.ts:487-495) and `water_yard` defaults `secured` to
`housing === 'confined'` (species-husbandry.ts:510-514). `guardianWalkReduction` then returns 0
(species-husbandry.ts:617-632) and `assignGuardian` rejects `GUARDIAN_WALK_STALE`
(predation.ts:327-329): the dog can never protect. See finding G1.
