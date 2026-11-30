# Gate 3 — Progressive and bounded (guardian dogs)

Fatigue, health decline, walk staleness and predation losses worsen under explicit clamps and bounded integers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeatedly skipping `walk_guardian_dogs` and feed/water across `end_day` calls drives the decay; `SPECIES_CHORES.walk_guardian_dogs` sets a 7-day interval and 800-cent cost. | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` |
| Registration/availability predicate | Walk freshness is 30 days (`GUARDIAN_WALK_FRESH_DAYS`), health floor 40% (`GUARDIAN_MIN_HEALTH_PCT`) with full effect at +30 points, and effect capped at 0.55; these are file-local constants inside `guardianWalkReduction`, not caller-settable. | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` |
| Handler | `performSpeciesChore` stamps one walk per phase; `advanceOwnerWellbeing` adds 6 fatigue points per hour above 10 h, 6 above 12 h and 4 per night hour; rest clears 18 fatigue and 25 sleep debt. | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` |
| Engine mutation | `guardianWalkReduction` multiplies `freshness * headFactor * healthFactor`, all clamped to `[0,1]`, and fails closed on bad `yardSiting`; `predationRisk` caps nightly probability at 0.2; `slipRate` caps at 0.25. | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`; `src/farmbench/engine/predation.ts#predationRisk`; `src/farmbench/engine/wellbeing-system.ts#slipRate` |
| Scheduler/Night caller | `createLaborSystem` chains `advancePredationNight` and `advanceSpeciesChoresNight`; `advanceOwnerIllnessNight`, `advanceIncidentsNight` and `createLaborSystem` run nightly. | `src/farmbench/engine/labor-system.ts#createLaborSystem` |
| Persisted state | `HerdState.predation` stamps, `guardianHerdIds`, `healthPct`, `head`, owner wellbeing and injury seam. | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#HerdPredationState`; `src/farmbench/engine/wellbeing-system.ts#OwnerWellbeingState` |
| Observation/alert | `speciesChoreAlerts`, `predationRiskView`, `predationAlerts`, `get_owner_status` and `herdWelfare` show decay and deadlines before irreversible loss. | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/predation.ts#predationRiskView`, `#predationAlerts`; `src/farmbench/engine/wellbeing-system.ts#ownerStatus` |
| Recovery action | A fresh walk restores effect within the ceiling; `OWNER_RECOVERY_DAYS` and `OWNER_IMMOBILE_DAYS` bound injury recovery; `checkBarnHygiene` restores bedding to 95. | `src/farmbench/engine/wellbeing-system.ts#OWNER_RECOVERY_DAYS`, `#OWNER_IMMOBILE_DAYS`; `src/farmbench/engine/predation.ts#checkBarnHygiene` |
| Buyer/disposal gate | Lost protection flows into `predationRisk` and `advancePredationNight` losses; no dog product is minted at any outlet. | `src/farmbench/engine/predation.ts#advancePredationNight`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` |
| Ledger/NAV settlement | Kill/care/disposal post through `postLedgerEntry`; disabled protection lowers protected-herd value in `computeNav`. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
