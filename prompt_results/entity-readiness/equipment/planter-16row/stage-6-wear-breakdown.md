# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional.** Wear formula, cold-season factor, breakdown hazard cap and condition work-rate degradation are live and consequential. Service-due is observable but the actual Night service runs only on explicit opt-in.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| Wear = min(5, hours × wearFactor × 0.1 × weather) | `applyMachineWear` `engine/machinery.ts:175-198` | source-verified | PASS |
| Cold factor 2 vs mild 0.5 | `COLD_WEAR_MULTIPLIER` `:83`; `createMachinerySystem` `engine/machinery-system.ts:218` | source-verified | PASS |
| Service at 100 h / 500 km | `MACHINE_SERVICE_INTERVAL_HOURS` `engine/machinery.ts:151`; `MACHINE_SERVICE_DISTANCE_KM` `:338`; `machineHoursUntilService` `:156-163` | source-verified | PASS (hours; km only for trucks) |
| Maintenance 2% value + 12,000¢ | `machineMaintenanceCostCents` `engine/machinery.ts:166-172`; `runScheduledMaintenance` `engine/machinery-system.ts:1139-1233` | source-verified | PASS |
| Service is automatic when due | `runScheduledMaintenance` loops only `maintenanceScheduled === true` `engine/machinery-system.ts:1141-1143`; opt-in via `schedule_maintenance` (`NOTICE_TOOL_BY_CODE` `engine/observe-alerts.ts:1515-1517`) | source-verified | PARTIAL (F13) |
| Hazard = min(.25, .01+.15×((100-cond)/100)×min(1,h/10)), capped .6 | `breakdownHazard` `engine/machinery.ts:201-211`; progression cap `engine/machinery-system.ts:216` | source-verified | PASS |
| Work-rate factor 1 / .8–.9 / grounded <40 | `machineWorkRateFactor` `engine/machinery.ts:214-221`; scheduler use `engine/scheduler/index.ts:600`; `machineGrounded` `:401-403` | source-verified | PASS |
| Degraded 0.8 at 9 ac/h is economic loss | Rate factor reduces productive hours, but 9 ac/h itself is unused (F2) | source-verified | PARTIAL |

## Full trace

- **Public tool / action + exact schema:** `get_machinery_status` (`tools/registry/machinery.ts:184-303`) exposes `hoursUntilService`, `grounded`, `condition`; `schedule_maintenance` / `manage_shop` (`tools/registry/shop.ts`) and `repair_machine` expose service actions.
- **Registration / availability predicate:** `machineryToolEntries` `tools/registry.ts:169`; Night maintenance gated by `clock.phase === 'night'` `engine/machinery-system.ts:301-303`.
- **Handler:** `createMachinerySystem.run` `engine/machinery-system.ts:150-309`; wear at `:232,249`; breakdown pause at `:262-290`.
- **Engine mutation:** `applyMachineWear` recomputes resale via `withRecomputedResale` `engine/machinery.ts:286-298`; breakdown stamps `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` `engine/machinery-system.ts:231-247`; service restores condition to 100 and posts cash `:1190-1232`.
- **Scheduler / Night caller:** `createMachinerySystem` registered as `machinery` slot `engine/tick.ts` CANONICAL_SYSTEM_ORDER; scheduler wear `engine/scheduler/index.ts:1577-1608`.
- **Persisted state + invariants:** machine condition/resale non-negative safe-integer sweeps `engine/state/invariants.ts:896-904`; `workOrders` bound-machine uniqueness `:842`.
- **Observation / alert:** `MACHINE_BREAKDOWN` → `repair_machine` and `DUE_SERVICE` → `schedule_maintenance` `engine/observe-alerts.ts:1499,1517`; `paused_operator` reason `machine breakdown` surfaced by `buildObservation` (`lat.md/tools.md:24`).
- **Ledger / NAV settlement:** maintenance posts `repairs` debit / `cash` credit once `engine/machinery-system.ts:1196-1213`; condition gain raises resale via `withRecomputedResale`.
- **Exact source symbols:** `engine/machinery.ts#applyMachineWear:175`, `#breakdownHazard:201`, `#machineWorkRateFactor:214`, `#machineHoursUntilService:156`, `#machineGrounded:401`; `engine/machinery-system.ts#createMachinerySystem:144`, `#runScheduledMaintenance:1139`; `engine/scheduler/index.ts#runScheduler` (`:600`).
- **Evidence class:** source-verified; no runtime probe.
