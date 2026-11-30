# Gate 6 — Observable and actionable (broilers)

Chore, poultry, care, thermal and processing observations disclose cause, severity, batch ids, deadline and enabling tool before the batch is lost.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Read-only status tools require no payment and stay available in every phase | `get_herd_status`, `get_species_status` schemas |
| Registration/availability predicate | `herdRationStatus` now feeds `get_herd_status`, so ration completeness is visible without a sale attempt | `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Handler | Status handlers derive neglect, ration days and the disposal would-be charge from persisted seams | `src/farmbench/engine/care.ts#careStatus`, `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview` |
| Engine mutation | Alerts are computed from the same litter/health/disease state the Night mutates | `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions` |
| Scheduler/Night caller | Night notices carry unique ids and name the resolving tool before loss is terminal | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Persisted state | Alerts read, never write, herd state; no observation mints or clears damage | `src/farmbench/engine/observe.ts#buildObservation` |
| Observation/alert | Due-work, heat, water, disease, mortality-pickup, withdrawal and refusal alerts each carry cause, ids, deadline and enabling tool | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Every alert maps to a paid corrective tool (`perform_species_chore`, treat, dispose, depopulate) | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer/disposal gate | Sale-gate refusal codes are surfaced in status before dispatch, including the late-sale feed-waste flag | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | No observation posts ledger rows; economics stay in the paid handlers | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
