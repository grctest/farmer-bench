# Gate 06 — Observable and actionable

Scope, maturity and cut-window, holding-window, frost, stone and bruise, cooler temperature and RH, demand-cap, and breakdown alerts disclose cause, severity, ids, deadline, and enabling tool before loss, except defoliation-timing guidance.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_observation`, field status, inventory, and cooler/demand views | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Observation tools phase `*` with enablingTool hints to real tools | `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Handler | Holding, frost, and demand alert builders map state to notices | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Engine mutation | Cut-window, readiness, grade, and cooler-gate math feed alerts | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Scheduler/Night caller | Night surfaces holding-window expiry and frost before terminal loss | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Persisted state | Implement, field, lot, cooler temp/RH, demand, and breakdown ids published | `src/farmbench/engine/flower-quality.ts#NO_COOLER_TEMPERATURE_C`, `src/farmbench/engine/flower-quality.ts#NO_COOLER_RH_PCT` |
| Observation/alert | Scope refusal, maturity, frost, bruise, moisture, cooler, and demand notices | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Re-cut, cure, cool, sort/cull, and repair named as enabling tools | `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast` |
| Buyer/disposal gate | MISSING — no defoliation-timing alert tying top/lift timing to sugar/tare outcome | MISSING — see F-08-02 |
| Ledger/NAV settlement | Demand caps and budget disclosed before commitment | `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`, `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |

Verdict: Partially functional

Evidence class: source-verified
