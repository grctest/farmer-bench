# Gate 1 — Triggerable and reachable

Every dog omission, delay, overload, wrong assignment, unsafe yard, injury, and death case is reachable through public tools and Night systems.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `buy_livestock` buys `guardian_dog` (0-4); `perform_species_chore` runs `walk_guardian_dogs`, `repair_yard`, `water_yard`; `manage_predation action=assign_guardian` links cover | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Registration/availability predicate | Livestock-gated tools advertised once a herd exists; species gate maps `guardian_dog`/`dog` to `working_dog` | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/engine/species-husbandry.ts#detailKindFor` |
| Handler | `performSpeciesChore` validates herd, species, funds, one-claim-per-phase; `assignGuardian` validates live/fit/walked dog | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/predation.ts#assignGuardian` |
| Engine mutation | Walk stamps, yard re-siting, care ledger, guardian links, injury liability | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`; `src/farmbench/engine/predation.ts#assignGuardian`; `src/farmbench/engine/wellbeing-system.ts#postGuardianDogLiability` |
| Scheduler/Night caller | Night predation draws, mortality settlement, species-chore decay | `src/farmbench/engine/predation.ts#advancePredationNight`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` |
| Persisted state | `HerdState` with `yardSiting`, `predation.guardianHerdIds`, walk stamps, care ages | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Due-walk, yard, stale-assignment, and predation-risk alerts name enabling tools | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/predation.ts#predationAlerts`; `src/farmbench/engine/predation.ts#predationRiskView` |
| Recovery action | Feed/water/vet care, paid walk, paid yard repair/watering, reassignment, predator control, disposal, replacement | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/predation.ts#installPredatorControl` |
| Buyer/disposal gate | No dog product exists; dead stock refused at sale | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Ledger/NAV settlement | Chore, disposal, liability, and replacement cash post once into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
