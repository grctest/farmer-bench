# Gate 07 — Recoverable at real cost

Re-cut, re-lift, cure, cool, sort and cull, regrade-at-gate, repair with parts, custom hire, and replacement are reachable, bounded, and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest, configure, calibrate, lay-up, repair, store, and market verbs | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | Repair needs parts delay and downtime; cooler capacity gates intake | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` |
| Handler | Repair and cull handlers charge cost and rewrite grade/quantity once | `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Engine mutation | Cure outcome, holding loss, and flower decay bound recovery effect | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` |
| Scheduler/Night caller | Scheduled maintenance and lay-up passes bound next-season readiness | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Cure days, cooler state, cull history, parts stock, and downtime updated | `src/farmbench/engine/shop.ts#orderParts`, `src/farmbench/engine/shop.ts#openRepairJob` |
| Observation/alert | Quotes, delays, cure forecasts, and demand caps disclosed before commitment | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Recovery action | MISSING — 35/42-day acquisition leads have no expedited custom-hire seam, so in-window breakdown always misses | MISSING — see F-08-03 |
| Buyer/disposal gate | Regrade-at-gate uses persisted grade bands, never caller labels | `src/farmbench/engine/crop-quality.ts#sugarBeetGradeForMeasuredQuality` |
| Ledger/NAV settlement | Fuel, parts, labour, fees, and cull post once via ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
