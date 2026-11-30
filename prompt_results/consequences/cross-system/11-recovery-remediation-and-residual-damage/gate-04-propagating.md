# Gate 04 — Propagating

Recovery and residual damage reach sibling lots, herd cohorts, machines, fields, buyers, insurance, and shared NAV through real callers; one machine's cleaning never clears another's debit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sprayer, market, logistics, and machinery tools act per entity id | `src/farmbench/tools/registry/sprayer-hygiene.ts`, `src/farmbench/tools/registry/machinery.ts` |
| Registration/availability predicate | Per-entity availability; sibling entities keep independent predicates | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Cleanup and sale handlers resolve contamination per machine/field pair | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` |
| Engine mutation | Field debits persist per machine; storage efficacy folds both residue and contamination | `src/farmbench/engine/sprayer-hygiene.ts#recordContamination`, `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor` |
| Scheduler/Night caller | Shared crew/machine capacity orders recovery across entities | `src/farmbench/engine/scheduler/index.ts` (via `autoResumeDecision`) |
| Persisted state | Sibling lots, cohorts, and fields carry independent grade/hold/residue stamps | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Observation/alert | Alerts and projections name every affected entity, not just the first | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
| Recovery action | Disposal and duty-cost paths resolve per method with compliance checks | `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/waste-system.ts#deadStockCompliance`, `src/farmbench/engine/waste-system.ts#wasteDutyCostCents` |
| Buyer/disposal gate | Each buyer prices the presenting lot's persisted grade and withdrawal state | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Shared NAV absorbs per-entity recovery costs and residual losses once each | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: source-verified
