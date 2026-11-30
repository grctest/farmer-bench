# Gate 6 — Observable and actionable (layer hens and eggs)

Before eggs or the flock are lost, status tools and alerts disclose cause, severity, flock ids, deadline and an enabling tool for each layer failure.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_herd_status`, `get_species_status`, `get_animal_enterprise_status`-equivalent status reads and `manage_poultry action=status` are read-only; `assess_copper_risk`-style dry runs exist for minerals. | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` |
| Registration/availability predicate | `speciesChoreAlerts` skips unregistered detail for chore-specific due dates but emits an `unregistered` hint naming `register_species_detail` in the message; `poultryAlerts` reports a missing coop with `enablingTool: create_housing`. | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryRegistration` |
| Handler | `careStatus` returns ledger-derived ages and neglect reasons; `speciesChoreAlerts` emits `dueDay`, `choreId` and `enablingTool`; `poultryAlerts` emits shell/light/molt severity. | `src/farmbench/engine/care.ts#careStatus`, `#penCleaningDueDays`, `#daysSinceBedding`; `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/poultry.ts#poultryAlerts` |
| Engine mutation | Observation is read-only; `buildObservation` merges `domainObservationAlerts`, species chore alerts, poultry alerts and `poultryNextActions` into the published payload. | `src/farmbench/engine/observe.ts#buildObservation`, `#observationPoultryNextActions`; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`; `src/farmbench/engine/observe-views.ts#buildObservationTail` |
| Scheduler/Night caller | Night decay and missed-chore notices are written before the next observation, so a missed `collect_eggs` is visible the following day via `SPECIES_CHORE_MISSED`. | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | `HerdState.healthPct`, `productUnits`, disease/quarantine and `SpeciesDetailState` stamps are the observed truth; no caller label is published as a substitute. | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#SpeciesDetailState` |
| Observation/alert | Alert ids `species:H-001:manage_litter`, `species:H-001:collect_eggs:missed`, `poultry:shell:<batch>`, `poultry:molt:<batch>` and `poultry:next:collect:H-001` name the flock, cause and enabling tool. | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions` |
| Recovery action | Each alert carries `perform_species_chore choreId=...`, `manage_poultry action=light/molt`, `manage_livestock action=feed`, or `create_housing`; the sale-gate code carries `livestockSaleEnablingTool`. | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer/disposal gate | Sale refusals return `LOT_QUARANTINED`, `RESIDUE_REJECTED`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE` and `UNSOUND_LOT` with enabling tools instead of silent acceptance. | `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Observation payloads expose derived NAV basis from `weanedHerdNavCents`/sale-gate `navCents`; no alert posts cash itself. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-value.ts#weanedHerdNavCents`; `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — no observation discloses egg storage temperature or grade decay because no such state exists; shell alerts use a 80% threshold only.

Verdict: Fully functional
Evidence class: source-verified
