# Gate 07 — Recoverable at real cost

Re-cut, re-rake, re-bale and dry, storage move, testing, feed supplement, repair with parts, and replacement are reachable, bounded, and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Forage, configure, calibrate, lay-up, repair, and supplement verbs | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Repair needs parts delay and downtime; lay-up gates readiness | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Handler | Repair and test handlers charge cost and stamp turnaround | `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/forage.ts#testForageLot` |
| Engine mutation | Re-bale and storage move regrade only via persisted moisture/storage change | `src/farmbench/engine/forage.ts#forageBaleQualityFactor` |
| Scheduler/Night caller | Scheduled maintenance and lay-up passes bound next-season readiness | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Repair quotes, downtime ticks, test state, and storage occupancy updated | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Observation/alert | Quotes, delays, and test turnaround disclosed before commitment | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Recovery action | MISSING — custom-hire as paid alternative capacity has no dedicated forage seam | MISSING — see F-07-03 |
| Buyer/disposal gate | Tested lots clear blocks only via assay state, never free | `src/farmbench/engine/forage.ts#testForageLot` |
| Ledger/NAV settlement | Fuel, parts, labour, testing, and feed post once via ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
