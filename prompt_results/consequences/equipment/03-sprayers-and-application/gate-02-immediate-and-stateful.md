# Gate 02 — immediate-and-stateful

Immediate and stateful — the first material effect changes persisted quantity, quality, condition, contamination, inventory, capacity or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same spray/hygiene/calibration tools as Gate 01 | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` |
| Registration/availability predicate | Unregistered sprayer blocked from hygiene actions with an enablingTool pointer | `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` |
| Handler | `applySprayWorkOrder` mutates field/crop/product state on success | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Engine mutation | Residue recorded per machine/field; contamination on unclean changeover; coverage efficacy applied | `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue`; `#recordContamination`; `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` |
| Scheduler/Night caller | Work-order activation persists order effects; Night tick advances REI/withdrawal clocks | activation path + Night tick |
| Persisted state | MISSING — dedicated sprayer boom/pump spill-release state object is not persisted; residue, contamination, product, field and REI state is persisted | residue + contaminationFactor persisted; spill-release object MISSING |
| Observation/alert | Hygiene alerts and label refusal codes surface before irreversible application | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts`; `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE` |
| Recovery action | Cleanout and legal rinsate disposal mutate hygiene state and charge fees | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `#disposeRinsate` |
| Buyer/disposal gate | Contaminated lots carry grade truth to sale gates | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | First-effect postings flow through a single ledger entry per mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
