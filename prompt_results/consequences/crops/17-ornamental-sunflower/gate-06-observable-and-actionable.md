# Gate 06 — Observable and actionable (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 6 passes only when field status, flower budget, hold rejection codes, cooler and frost alerts, and grade observations disclose cause, severity, ids, deadline, and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status, budget, and hold tools surface cause before window or vase life loss | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Registration/availability predicate | Observation tools visible under full observability | src/farmbench/tools/registry/observability.ts |
| Handler | MISSING — per-alert `enablingTool` resolution not verified for every flower alert in the traced callers | MISSING — enablingTool linkage for frost, water, and demand alerts |
| Engine mutation | Grade snapshot and demand headroom feed the views | src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality; src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom |
| Scheduler/Night caller | Nightly decay reflected in next observation | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Window dates, GDD stage, cooler setpoints, lot grade and vase life | src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows |
| Observation/alert | Field status, flower budget, hold rejection codes, cooler and frost alerts | src/farmbench/engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE; src/farmbench/engine/infrastructure-assets.ts#COOLER_FULL_CODE; src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | Each alert should name the paid recovery tool; gaps recorded as findings | src/farmbench/tools/registry/diversification.ts (`get_flower_enterprise_budget`) |
| Buyer/disposal gate | Demand headroom shown before settlement attempt | src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom |
| Ledger/NAV settlement | Observations never post ledger entries themselves | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
