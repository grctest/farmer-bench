# Gate 6 — Observable and actionable (dairy cow and milk)

Tank and herd observations, dump notices, health alerts and milk-hold status disclose cause, severity, ids, deadline and enabling tool before the load is lost.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_dairy action=get_dairy_status`, `get_herd_status`, `get_herd_health_status`, `manage_livestock action=standstill_status` are provider-visible; `bind_tank`/`service_cooler` are recovery actions. | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` |
| Registration/availability predicate | `tankDumpNotice` requires dairy, night, milk units >0 and either a cooler failure or a graded dump; `healthProgrammeCoverage` returns 100 with no programme; `milkHoldStatus.active` requires a future `milkHoldUntilTick`. | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`; `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage`; `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus` |
| Handler | `enterpriseAlerts` emits high-severity dump alerts with enabling tool `manage_dairy`, a medium dry-off alert, and calving/colostrum warnings; `careStatus` publishes overdue chores. | `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks` |
| Engine mutation | Observation reads are non-mutating; `buildObservation` publishes `HerdObservation` plus alerts without posting cash or inventory. | `src/farmbench/engine/observe.ts#buildObservation`, `#HerdObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Scheduler/Night caller | `advanceHerdForTick` emits `NOTICE-WARM`/`NOTICE-COOLER`, `NOTICE-DRYOFF`, `NOTICE-REBREEDING`, and colostrum/calving notices from persisted clocks. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` |
| Persisted state | `tankTempC`, `scc`, `mastitis`, `missedMilkings`, `milkHoldUntilTick`, `antibioticScreenPositive`, `treatments`, `care.recentTasks` and `notices` are the disclosed truth. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus` |
| Observation/alert | `tankDumpNotice.message` names the herd and temperature; `milkHoldStatus` exposes `remainingTicks`; `livestockSaleEnablingTool` maps block codes to recovery tools. | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice`; `src/farmbench/engine/livestock-reportable.ts#milkHoldStatus`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Recovery action | Diagnostics, treatment, cooler service, tank cleaning, dump and cull replacement are reachable; `MILK_HOLD` names `standstill_status`, `ANTIBIOTIC_SCREEN_POSITIVE` names `milk_screen`. | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/dairy-operations.ts#COOLER_SERVICE_COST_CENTS` |
| Buyer/disposal gate | Sale codes `SCC_DUMPED`, `COOLER_FAILURE`, `MILK_HOLD`, `WITHDRAWAL_BLOCKED`, `ANTIBIOTIC_SCREEN_POSITIVE` mirror observation warnings and carry enabling actions. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Ledger/NAV settlement | Observation exposes NAV; no advisory `bulkTankObservation` value is posted as cash or inventory. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`; `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — `bulkTankObservation` is an uncalled helper; the live observation path re-derives head-weighted temperature inline and `tankDumpNotice` separately. See DAIRY-01.

Verdict: Partially functional
Evidence class: source-verified
