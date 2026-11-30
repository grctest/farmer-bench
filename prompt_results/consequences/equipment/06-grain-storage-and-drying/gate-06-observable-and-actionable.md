# Gate 06 — Observable and actionable

Bin-safety, heating, moisture, capacity, due-inspection, and grade alerts disclose cause, severity, ids, deadline, and enabling tool before loss, except confined-space entry enforcement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_observation`, inventory, notices, and pre-sale risk views | `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Observation tools phase `*`; enablingTool hints resolve to real tools | `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Handler | Risk readout maps lot state to dry_safe/wet_holding/limit_exceeded/heating | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Engine mutation | Mycotoxin index, heating risk, and next-day loss computed from lot truth | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Scheduler/Night caller | Night surfaces heating and limit-exceeded status before the next accrual | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Persisted state | Lot id, moisture, clock hours/limits, and storage quality published | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Observation/alert | Heating, wet-limit, capacity, and due-inspection notices with cause/ids | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` |
| Recovery action | Aerate, batch-dry, transfer, prep/bait, and repair named as enabling tools | `src/farmbench/engine/drying.ts#aerateGrainLot`, `src/farmbench/engine/drying.ts#planDryerBatch` |
| Buyer/disposal gate | Sample-grade suspicion published before sale via threshold | `src/farmbench/engine/drying.ts#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` |
| Ledger/NAV settlement | MISSING — `binEntryAllowed` gate has no live tool caller enforcing O2/crust/harness/observer | MISSING — see F-06-02 |

Verdict: Partially functional

Evidence class: source-verified
