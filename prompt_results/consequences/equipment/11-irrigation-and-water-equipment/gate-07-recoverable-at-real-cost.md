# Gate 7 — Recoverable at real cost

Irrigation, winterization, pivot/well/pump repair, burst repair and drainage are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Irrigate, winterize, service and repair tools public | `src/farmbench/tools/registry/water.ts#waterToolEntries` |
| Registration/availability | Repair gated on parts, delay and downtime | `src/farmbench/engine/shop.ts#openRepairJob` |
| Handler | Burst repair clears field at bounded cost | `src/farmbench/engine/water-rights.ts#clearBurstFromField` |
| Engine mutation | Pivot service applies bounded gain for cash | `src/farmbench/engine/water-operations.ts#servicePivot` |
| Scheduler/Night caller | Night maintenance runs scheduled service | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Persisted state | Repair history retained; freeze history not wiped | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Observation/alert | Repair costs disclosed before commitment | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Recovery | Rights re-acquired at posted cost | `src/farmbench/engine/water-rights.ts#acquireWaterRight` |
| Buyer/disposal | Machine repair restores bounded resale condition | `src/farmbench/engine/machinery.ts#repairMachine` |
| Ledger/NAV settlement | Each recovery posts once; no duplicate charge | `src/farmbench/engine/shop.ts#completeRepairJob` |

MISSING — verified containment/cleanup cost path for burst/over-watering spill beyond
pipe repair: no containment action, runoff-reporting threshold or separate cleanup
settlement was verified.

Verdict: Pass (core recovery live; spill containment partial, tracked as finding)
Evidence class: source-verified
