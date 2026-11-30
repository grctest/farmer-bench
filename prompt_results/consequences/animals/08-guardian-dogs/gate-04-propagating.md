# Gate 4 — Propagating (guardian dogs)

Lost dog deterrence spreads to protected herds, other livestock, neighbours, carcass disposal and owner availability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_predation` `action=assign_guardian/install/dispose/hygiene/risk/status` and `perform_species_chore` are the public coupling points; `PREDATOR_CONTROLS` has no `guardian_dog` entry, so a dog is never an installable priced control. | `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS`, `#assignGuardian` |
| Registration/availability predicate | `assignGuardian` links a dog herd to a protected herd only if the dog is live, fit, freshly walked and under `MAX_GUARDIAN_HERDS = 4`; `assignedGuardianReduction` recomputes from live dog state on every read. | `src/farmbench/engine/predation.ts#assignGuardian`, `#assignedGuardianReduction`, `#MAX_GUARDIAN_HERDS` |
| Handler | `predationRisk` combines seasonal predator draws, decaying control efficacy and `assignedGuardianReduction`; `advancePredationNight` posts bounded kills and death movements. | `src/farmbench/engine/predation.ts#predationRisk`, `#advancePredationNight`, `#uncollectedCarcassCount` |
| Engine mutation | A kill empties the dog herd → `withoutGuardianWalkStamp` clears its walk immediately; `predationIntroductionMultiplier` feeds `advanceHerdDisease` on the affected herd and coupled herds. | `src/farmbench/engine/species-husbandry.ts#withoutGuardianWalkStamp`, `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Scheduler/Night caller | `createLaborSystem` chains `advancePredationNight`, `advanceSpeciesChoresNight`, `advanceIncidentsNight`; `advanceNight` owner illness affects availability. | `src/farmbench/engine/labor-system.ts#createLaborSystem` |
| Persisted state | `HerdState.predation.guardianHerdIds` on protected herds, dog `HerdState.predation` stamps, `MAX_PREDATION_EVENTS = 24` retained kill events and owner injury seam. | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#HerdPredationState`; `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS`; `src/farmbench/engine/wellbeing-system.ts#OwnerInjurySeam` |
| Observation/alert | `predationRiskView` and `predationAlerts` publish which protected herd lost cover; `get_owner_status` publishes injury/unavailability. | `src/farmbench/engine/predation.ts#predationRiskView`, `#predationAlerts`; `src/farmbench/engine/wellbeing-system.ts#ownerStatus` |
| Recovery action | `installPredatorControl` (electric fence/night penning/lighting/permit-gated trap), `checkBarnHygiene`, `chooseDisposalMethod` and reassignment are priced, bounded alternatives. | `src/farmbench/engine/predation.ts#installPredatorControl`, `#checkBarnHygiene`, `#chooseDisposalMethod`, `#DISPOSAL_METHODS` |
| Buyer/disposal gate | Predation losses reduce protected livestock health/head, which `livestockSaleGate` and `processorDeliveryAcceptance` price; uncollected carcasses add attractance. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`; `src/farmbench/engine/predation.ts#uncollectedCarcassCount` |
| Ledger/NAV settlement | Disposal and control costs post through `postLedgerEntry`; `computeNav` values reduced protected herds and `accruedLiabilitiesCents` carries uncollected carcass liability. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#accruedLiabilitiesCents` |

Verdict: Fully functional
Evidence class: source-verified
