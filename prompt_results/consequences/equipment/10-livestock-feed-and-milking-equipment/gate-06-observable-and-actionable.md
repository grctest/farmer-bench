# Gate 6 — Observable and actionable (feed/milking)

Upkeep, tank, health and work alerts disclose cause, severity, affected ids, progression, deadlines and enabling recovery before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_machinery_status`, `get_upkeep`, tank/health/work status reads | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (stale-stamp signal), `src/farmbench/engine/observe.ts#buildObservation` |
| Registration/availability predicate | Alerts fire from persisted clocks/flags (dry fuel, overdue, bad ration, missed milking, rising SCC/temperature, grounded, unsafe milk) | `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `src/farmbench/engine/dairy-operations.ts#tankCoolingOk` |
| Handler | Observation builder assembles cause/severity/ids/deadline/`enablingTool` | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | N/A (read path over Gates 2-3 writers) | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Scheduler/Night caller | Alerts evaluated on tick/Night in time to act before the dump/stranding | `src/farmbench/engine/livestock-tick.ts#tankDumpNotice` |
| Persisted state | Fuel, overdue, ration status, SCC, tank temp, `outOfService`, milk grade | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Observation/alert | This gate's subject: `bulkTankObservation`, `tankDumpNotice`, `herdHealthAlerts`, `herdWorkAlerts`, machinery upkeep alerts — each with `enablingTool` | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`, `#tankDumpNotice`, `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts`, `src/farmbench/engine/herd-work.ts#herdWorkAlerts` |
| Recovery action | Each alert names its recovery (service, calibrate, cleanout, health work, cooler repair, disposal) | `src/farmbench/engine/observe.ts#buildObservation` (`enablingTool`) |
| Buyer/disposal gate | Pre-sale grade/quotes make refusal visible before commitment | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Ledger/NAV settlement | Alert-driven recovery costs are the same ledger entries the alert predicts | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

No post-loss-only warning was found in the traced alert seams; `enablingTool` resolution is recorded per alert in the matrix.

Verdict: **Fully functional**

Evidence class: source-verified
