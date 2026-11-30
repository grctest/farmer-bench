# Gate 4 — Propagating (broilers)

One sick bird reaches pen-mates and the whole batch, and a rejected load reaches other lots, crew and processor capacity through real coupling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Introduce a sick bird via purchase/movement; no cross-pen label can isolate a shared batch | `buy_livestock`, `move_herd` schemas |
| Registration/availability predicate | Disease applies per herd; one batch is one herd sharing litter, air, feed and water points | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Handler | Night disease advance stamps severity 0.3 with 14-day quarantine on the whole herd | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `#herdQuarantined` |
| Engine mutation | Neighbour-herd pressure (`severity x proximity x 0.25`, capped) folds into `introductionMultiplier` for adjacent flocks | `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier`, `#NEIGHBOUR_PRESSURE_CAP` |
| Scheduler/Night caller | Tick wires predation-hygiene multiplier times neighbour pressure into the disease draw | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` |
| Persisted state | Shared `litterConditionPct`, brooder stamp and disease state propagate batch-wide by construction | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` |
| Observation/alert | Infection notice names herd id and pathogen; quarantine blocks movement | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |
| Recovery action | Treatment, standstill and depopulation apply to the whole batch, not one bird | `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#depopulationPlan` |
| Buyer/disposal gate | One contaminated batch rejects its processing load; overflow defers other loads via the slot ledger | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#processorCapacityGate`, `#withProcessorSlotBooking` |
| Ledger/NAV settlement | Rejected loads post no payout; deferred loads settle on their slot day only | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
