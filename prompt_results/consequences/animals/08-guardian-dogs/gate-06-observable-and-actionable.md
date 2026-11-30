# Gate 6 — Observable and actionable (guardian dogs)

The agent sees dog-care, walk, yard, assignment, predation and owner-risk cause before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_species_status`, `get_herd_status`, `get_owner_status`, `manage_predation action=risk/status` and `get_herd_health_status` are registered and schema-exported. | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Read-only tools are phase-available; observation merges domain alerts on each read via `buildObservationTail`. | `src/farmbench/tools/registry.ts#toolViewFor`; `src/farmbench/engine/observe-views.ts#buildObservationTail` |
| Handler | `careStatus` derives dog feed/water/vet ages; `predationRiskView` returns current risk, cover reduction and blockers; `speciesChoreAlerts` returns due walks. | `src/farmbench/engine/care.ts#careStatus`, `#daysSinceVet`; `src/farmbench/engine/predation.ts#predationRiskView`; `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Engine mutation | `ownerStatus` publishes good/strained/critical band with fatigue, stress and sleep debt; `herdWelfare` publishes welfare penalties for a bad yard. | `src/farmbench/engine/wellbeing-system.ts#ownerStatus`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare` |
| Scheduler/Night caller | `buildObservation` is invoked from the observe tool path each read, after the last Night mutation. | `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | All readouts come from `HerdState`, `OwnerWellbeingState`, predator controls and disposal records, with no hidden efficacy counter. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/wellbeing-system.ts#OwnerWellbeingState` |
| Observation/alert | `predationAlerts`, `speciesChoreAlerts`, `careStatus`, `herdWelfare` and owner status disclose cause, severity, affected ids and enabling tool (`perform_species_chore`, `manage_predation`). | `src/farmbench/engine/predation.ts#predationAlerts`; `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/observe-views.ts#buildObservationTail` |
| Recovery action | Observation names `perform_species_chore action=walk_guardian_dogs`, `manage_livestock action=feed/water/vet`, `manage_predation action=install/hygiene/dispose/assign_guardian` and `buy_livestock`. | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Buyer/disposal gate | Observation never offers a dog-sale resolver; `speciesForLivestockProduct` has no dog mapping, so no misleading recovery hint is published. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` |
| Ledger/NAV settlement | `computeNav` and `environmentalQualityBreakdown` expose the financial consequence of lost protection through reduced protected-herd value. | `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown` |

Verdict: Fully functional
Evidence class: source-verified
