# Gate 1 — Triggerable and reachable

Public purchase/work-order/milking/ration/maintenance/Night paths reach every omission, delay, contamination, missed milking, cooling failure and breakdown for all three assets once the enterprise exists; bootstrap disclosure is helper-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Purchase, configure, ration, milking and maintenance tools public | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Registration/availability | Health/work Night tasks registered with due-task gates | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` |
| Handler | Ration evaluation and milking/settlement mutate herd/milk state | `src/farmbench/engine/livestock-ration.ts#evaluateRation` |
| Engine mutation | Missed sessions scale yield via bounded factor | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` |
| Scheduler/Night caller | Tank tick runs in the livestock Night pass | `src/farmbench/engine/livestock-tick.ts#dairyTankTick` |
| Persisted state | Tank temperature/capacity and herd SCC/health persist | `src/farmbench/engine/dairy-operations.ts#tankCoolingOk` |
| Observation/alert | Tank, health and work alerts name recovery | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Recovery | Service, calibration, vet/health work, repair, lay-up reachable | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Buyer/disposal | Dump gate and resale/auction consume persisted truth | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Ledger/NAV settlement | Milk, dump-loss, repair and health costs post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — live caller for `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath`:
the five-step bootstrap (acquire herd → parlor → tank → TMR → first milking, mapping to
public tools) is a pure disclosure helper, so agent planning guidance is unwired.

MISSING — live caller for `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick`
(herd-incident cleanout path) in the traced seams.

Verdict: Partial
Evidence class: source-verified (live paths + verified helper-only absences)
