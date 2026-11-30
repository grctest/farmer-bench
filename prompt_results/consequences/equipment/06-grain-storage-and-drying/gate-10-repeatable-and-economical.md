# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guards fail safely and support cost is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full store/dry/repair/sell cycle re-runnable next season | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Engine caps (dryer window, aeration hours, intake caps) fail safely on bad input | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL`, `src/farmbench/engine/drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL` |
| Handler | Range guards throw on non-finite moisture, hours, rates, and costs | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/drying.ts#dryingCostCents` |
| Engine mutation | Bounded loss curves cannot mint grain or cash on repeat calls | `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `src/farmbench/engine/drying.ts#storageValueCents` |
| Scheduler/Night caller | Tick runner advances seasons deterministically from persisted state | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Prep/inspection stamps and clocks carry into season two explicitly | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS`, `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` |
| Observation/alert | Season-two risk views recompute from carried state | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | MISSING — pest-population and spill-cleanup cost seams absent, so second-season economics understate those risks | MISSING — see F-06-04 |
| Buyer/disposal gate | Resale/auction paths remain available on aged structures | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Scoring separates technical support from cash viability | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Partially functional

Evidence class: source-verified
