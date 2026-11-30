# Gate 6 — Observable and actionable (swine)

The agent can see cause, severity, affected ids, deadlines and the enabling tool before irreversible swine loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Read-only `get_herd_status` now includes the `herdRationStatus` completeness readout | `src/farmbench/tools/registry/foundation.ts` (`herdRationStatus`), `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Registration/availability predicate | Status available in every phase with no payment; ration readout needs no sale attempt | `get_herd_status` schema |
| Handler | Status handlers derive neglect, feed/water days, ration days-remaining and gain-per-kg from persisted seams | `src/farmbench/engine/care.ts#careStatus`, `#daysSinceFed`, `#daysSinceWater`, `#PEN_CLEANING_INTERVAL_DAYS`, `#penCleaningDueDays` |
| Engine mutation | Alerts compute from the same density/ration/disease/manure state the Night mutates | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Scheduler/Night caller | Night notices carry unique ids and name the resolving tool before loss is terminal | `src/farmbench/core/ids.ts#uniqueNoticeId` (notice id discipline) |
| Persisted state | Alerts read, never write, herd state; no observation mints or clears damage | `src/farmbench/engine/observe.ts#buildObservation` |
| Observation/alert | Due feed/water, pen-cleaning, ration-gap, disease, quarantine, cold-wet piglet and manure/field alerts each carry cause, ids, deadline and enabling tool | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Every alert maps to a paid corrective tool (thin, repair, correct ration, vet, cleanup, cull) | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer/disposal gate | Sale-gate and acceptance codes surface in status before dispatch, including welfare-floor and capacity reasons | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorCapacityGate` |
| Ledger/NAV settlement | No observation posts ledger rows; economics stay in the paid handlers | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
