# Gate 7 — Recoverable at real cost

Service, calibration, cleanout/incident handling, health work, cooling repair, dumped-milk disposal and replacement are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Maintenance, calibration, repair and shop tools public | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability | Repair jobs gated on parts, delay and downtime | `src/farmbench/engine/shop.ts#openRepairJob` |
| Handler | Repair completion restores bounded condition | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Engine mutation | Machine repair applies quote, delay and downtime | `src/farmbench/engine/machinery.ts#repairMachine` |
| Scheduler/Night caller | Night maintenance runs scheduled service | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Persisted state | Health-task outcomes recorded without history wipe | `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Observation/alert | Downtime and parts disclosed in quotes | `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Recovery | Routine husbandry procedures restore bounded scores | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` |
| Buyer/disposal | Dumped milk disposed at computed loss, no value minted | `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents` |
| Ledger/NAV settlement | Recovery costs post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — distinct persisted cleanout/CIP state with cost read by ration/milk
settlement: cleanout behavior exists around the assets but no verified `lastCleanout`
stamp couples cost to settlement quality.

Verdict: Pass (core recovery live; cleanout-state coupling partial, tracked as finding)
Evidence class: source-verified
