# Gate 7 — Recoverable at real cost (irrigation/water)

Irrigation, winterization, pivot/well/pump repair, burst repair and drainage are reachable, bounded and charged once without erasing history; contamination and fire recovery are missing.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `irrigate`; winterize (`winterise_irrigation`); `walkPivotInspection`; `servicePivot`; `test_well`; `repair_infrastructure_asset`; `repair_structure`; `manage_water_ops`; drainage/outlet works | `src/farmbench/tools/registry/water.ts#waterToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (`manage_water_ops`), `src/farmbench/engine/water-rights.ts#walkPivotInspection` |
| Registration/availability predicate | Burst repair window `BURST_REPAIR_WINDOW_DAYS`; overdue-gated infra repair; parts/downtime-gated machine repair; frozen-trough heat cost | `src/farmbench/engine/water-rights.ts#BURST_REPAIR_WINDOW_DAYS`, `#BURST_PIPE_REPAIR_COST_CENTS`, `src/farmbench/engine/water-operations.ts#STOCK_WATER_ICE_BREAKING_CENTS`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Handler | `servicePivot` applies `PIVOT_SERVICE_GAIN`; uniformity via `pivotUniformityFactor`; burst cleared via `clearBurstFromField`; infra via `repairInfrastructureAsset`; machines via `repairMachine` + shop jobs | `src/farmbench/engine/water-operations.ts#servicePivot`, `#PIVOT_SERVICE_COST_CENTS`, `#PIVOT_SERVICE_GAIN`, `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`, `#clearBurstFromField`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Engine mutation | Bounded once-only effects: winterization flag, cleared burst, restored uniformity/condition, cleared overdue — history retained | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#clearBurstFromField` |
| Scheduler/Night caller | Downtime/repair windows pause affected orders; completion re-enables once | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | Post-recovery water/moisture/condition with retained freeze/burst/right history | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Observation/alert | Quotes disclose water/energy/parts/labour/cash/downtime before commitment | `src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS`, `#totalBurstRepairCostCents` |
| Recovery action | This gate's subject: each recovery is idempotent (duplicate winterize/burst-repair guarded; no double charge or double heal) | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#clearBurstFromField` |
| Buyer/disposal gate | Post-repair sale/collateral reflects remaining history without compounding | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Water, energy, parts, labour, cash, fines and downtime post once in integer cents | `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — contamination remediation and fire recovery writers. Recorded as F-W1/F-W2.

Verdict: **Partially functional**

Evidence class: source-verified
