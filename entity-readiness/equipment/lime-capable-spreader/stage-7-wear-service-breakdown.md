# Stage 7 — Wear, service and breakdown

**Stage verdict:** Partially functional (`LCS-010`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Wear formula `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | `engine/machinery.ts#applyMachineWear:175-198` (`:181-183`); live callers `machinery-system.ts:232,249`, `scheduler/index.ts:1597-1600`, `tools/registry/machinery.ts:1344` | `source-verified` | Executed / Effective | Pass — hours and condition persisted through `withRecomputedResale` (`:186-197`, `:286-298`) |
| Service due at 100 engine-hours; countdown truthful | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`; status `machinery.ts#get_machinery_status:245-246`; scheduler auto-service at `schedule_maintenance`/Night (`machinery.ts:639-677`, `machinery-system.ts#runScheduledMaintenance:1139-1235`) | `source-verified` | Observable / Effective | Pass — countdown from persisted hours; overdue hours raise breakdown via `machineryNeglectUpliftPct:416-426` |
| Service at 500 km | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338` and `#machineServiceOverdue:405-408` (comment explicitly "500 km element is tracked by trucks"); `recordMachineDistanceKm:1375-1390` and `applyMachineOdometer` (`machinery-system.ts:973-988`) are `realism_v1`-only | `source-verified` | Effective | **Fail — `LCS-010`** — no standard-ruleset distance accumulator for the spreader |
| `runScheduledMaintenance` debits 2% of machine value + 12000¢ | `machinery.ts#machineMaintenanceCostCents:166-172` (parts rate `0.02`, fee `12000`); `machinery-system.ts:1151-1164` (parts + fixed fee, max with canonical basis) and `:1196-1212` (`repairs`/`cash` post); condition restored `:1190-1195` | `source-verified` | Settled | Pass — cannot run without cash (`:1165-1188`, `MAINTENANCE_DEFERRED`) |
| `breakdownHazard = min(0.25, 0.01 + 0.15 × (100−condition)/100 × min(1,hours/10))` | `engine/machinery.ts#breakdownHazard:201-211`; live roll via `rollBreakdown:224-241` in `machinery-system.ts:219-247`, probability capped at 0.6 (`:216`) | `source-verified` | Executed / Observable | Pass — fresh spreader (100) at 8 h/day ≈0.012; used (58) ≈0.04; breakdown sets `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` |
| Breakdown alert and work-order recovery | `pauseWorkOrder(...,'machine breakdown',...)` (`machinery-system.ts:262-275`); observation alert names `repair_machine` and `activate_work_order` (`tools.md`, `observe-alerts.ts`); `REPAIR_COMPLETED` notice (`:517-531`) | `source-verified` | Observable / Recoverable | Pass — non-destructive pause, explicit enabling tools |
| Corrosive-lime extra hazard | no lime/machine-specific corrosion term exists in `breakdownHazard` or its callers | `source-verified` | Effective | Partial — "if modelled" condition in prompt is absent; not a defect, just unmodelled |

## Full end-to-end trace

- **Public tool / action + exact schema:** `schedule_maintenance` (`action schedule_maintenance`, `phase E`, generated schema `machineId`); `repair_machine`, `get_machinery_status`, `activate_work_order` (read/recovery). `phase:'E'` means Night service is pre-committed, matching the non-interactive Night rule.
- **Registration / availability predicate:** `schedule_maintenance` single entry `tools/registry/machinery.ts:636-678`; `repairToolEntries` `:634-635`; provider-visible, no state predicate.
- **Handler:** `schedule_maintenance:645-676` sets `maintenanceScheduled`; `repair_machine` `machinery-repair.ts:39-294` (stage 8); `get_machinery_status` read.
- **Engine mutation:** `applyMachineWear` (`machinery.ts:175-198`), `withRecomputedResale` (`:286-298`), `rollBreakdown` (`:224-241`), `pauseWorkOrder` (`machinery-system.ts:268-274`), `runScheduledMaintenance` (`:1139-1235`).
- **Scheduler / Night caller:** `createMachinerySystem` is slot `machinery` in `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`; Night branch runs `runScheduledMaintenance`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` (`machinery-system.ts:301-309`).
- **Persisted state + invariants:** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `partsStatus`, `maintenanceScheduled`, `mudWorkHours`, `weatherWearDeltaPct`; invariants `state/invariants.ts:896-902`, `state/invariants-extra.ts#assertConditions`.
- **Observation / alert:** `hoursUntilService`, `grounded`, `outOfService`, `mudWorkHours`, `weatherWearDeltaPct` (`machinery.ts:245-287`); `MAINTENANCE_DEFERRED`/`COMPLETED`, `REPAIR_COMPLETED`, breakdown pause alerts.
- **Ledger / NAV settlement:** service `repairs` debit / `cash` credit (`machinery-system.ts:1196-1212`); operating wear `repairs` debit via `postWorkOrderCosts` (`scheduler/index.ts:1237-1243`); condition lifts resale through `withRecomputedResale`, summed at `scoring.ts:461-462`.
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / units:** `applyMachineWear` has four live callers; `breakdownHazard` one live roll; `machineHoursUntilService` live in status/hazard; hours finite non-negative (`machinery.ts:977-979,202-206`); no caller-supplied condition.

## Finding references

- `LCS-010` — 500 km service interval unimplemented for implements in `standard` (Medium).
- `LCS-007` — cold-exposure resale write desyncs NAV (see stage 9, Medium).
