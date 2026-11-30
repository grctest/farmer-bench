# Gate 7 — Recoverable at real cost

Reconfigure, refuel/service, repair with parts, construct rework, inspect/repair and spill cleanup are reachable, bounded and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Repair, service, calibration and parts tools are public | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability | Shop jobs gate on parts availability and downtime | `src/farmbench/engine/shop.ts#openRepairJob` |
| Handler | Repair completion restores bounded condition for cash | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Engine mutation | Quoted repair applies parts delay and downtime days | `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Scheduler/Night caller | Night maintenance pass runs scheduled service | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Persisted state | Spill cleanup marks `cleaned` once, no double charge | `src/farmbench/engine/machinery.ts#cleanMachineSpill` |
| Observation/alert | Repair/spill notices name cost and completion | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` |
| Recovery | Construct defects reworked; assets inspected/repaired | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal | Custom-hire replacement quoted as alternative to repair | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` |
| Ledger/NAV settlement | All recovery costs post once to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — live caller for `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` and
`src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`: the
replacement-capacity alternative is a helper-only seam, so recovery defaults to repair.

Verdict: Pass (core recovery live; hire alternative helper-only, tracked as finding)
Evidence class: source-verified
