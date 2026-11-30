# Gate 6 — Observable and actionable (sheep)

`get_herd_status`, `careStatus`, `speciesChoreAlerts`, `predationRiskView` and sale-gate codes disclose cause, severity, ids, deadline and enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Read-only status tools stay available in every phase with no payment | `get_herd_status`, `get_species_status` schemas |
| Registration/availability predicate | Copper risk assessed dry-run before any `mineral-mix` exposure; rotation checked before grazing | `assess_copper_risk`, `src/farmbench/engine/grazing.ts#checkRotation` |
| Handler | Status handlers derive neglect, ration days, copper stamps and disposal preview from persisted seams | `src/farmbench/engine/care.ts#careStatus`, `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Engine mutation | Alerts compute from the same health/parasite/lameness/predation state the Night mutates | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`, `src/farmbench/engine/predation.ts#predationAlerts` |
| Scheduler/Night caller | Night notices carry unique ids and name the resolving tool before loss is terminal | `src/farmbench/core/ids.ts#uniqueNoticeId` (notice id discipline) |
| Persisted state | Alerts read, never write, herd state; no observation mints or clears damage | `src/farmbench/engine/observe.ts#buildObservation` |
| Observation/alert | Due grazing/rest, hoof/parasite, copper-risk, predation, quarantine and overdue-shear alerts each carry cause, ids, deadline and enabling tool | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Every alert maps to a paid corrective tool (rest, checks, sheep-mineral, guardian, shear, dispose) | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer/disposal gate | Sale-gate refusal codes surface in status before dispatch, including `attributionCapped` copper detail | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | No observation posts ledger rows; economics stay in the paid handlers | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
