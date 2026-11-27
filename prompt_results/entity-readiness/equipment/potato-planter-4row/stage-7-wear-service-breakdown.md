# Stage 7 — Wear, service and breakdown

**Stage verdict:** **Partially functional**. Wear, breakdown hazard, 100 h service countdown, maintenance cost, breakdown pause and recovery alert are source-verified. The advertised 500 km service leg has no standard-ruleset caller (PP4-12), and free condition restoration via no-kind calibration undermines the wear economy (PP4-06).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Effective — wear `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | `engine/machinery.ts:175-198`; `machinery-system.ts:218,249` | source-verified | PASS |
| Effective — persisted hours and condition | `machinery.ts:184-197`; `withRecomputedResale` (`:286-298`) | source-verified | PASS |
| Effective — service due at 100 h with truthful countdown | `machinery.ts:151-172`; `get_machinery_status` (`tools/registry/machinery.ts:245-246`) | source-verified | PASS |
| Effective — service due at 500 km | `machinery.ts:338,1375-1390`; `machinery-system.ts:980-986` (realism_v1 only) | source-verified | **FAIL — PP4-12** |
| Executed — `runScheduledMaintenance` debits 2% + 12,000¢ | `machinery-system.ts:1139-1205`; `machinery.ts:152-153,166-172` | source-verified | PASS (max of parts+fee and 2%+fee) |
| Executed — `breakdownHazard = min(0.25, 0.01+0.15×((100−c)/100)×min(1,h/10))`, live tick, cap 0.6 with cold/neglect | `machinery.ts:201-211`; `machinery-system.ts:204-217` | source-verified | PASS |
| Observable — disclosed alert + recovery tool | `machinery-system.ts:268-275`; `observe-alerts.ts:1499`; `lat.md/tools.md:24` | source-verified | PASS |
| Economic — no free condition mint | `machinery-logistics.ts:64-75` | source-verified | **FAIL — PP4-06** |

## Full trace

- **Public tool / action + exact schema.** `schedule_maintenance` action `schedule_maintenance`, phase `E` (`tools/registry/machinery.ts:639-677`), reads `machineId`; `get_machinery_status` (`:184-305`) reports `hoursUntilService`, `dueInHours`, `maintenanceScheduled`, `condition`, `outOfService`, `grounded`. `calibrate_equipment {machineId}` can mint +1 condition (PP4-06).
- **Registration / availability predicate.** `schedule_maintenance` is Evening-only (`machinery.ts:642`); `repair_machine` M/A/E; both admitted by `availableToolsForState` (`tools/registry.ts:498-517`).
- **Handler.** `schedule_maintenance.invoke` rejects unknown machine and double scheduling (`machinery.ts:646-664`), sets `maintenanceScheduled: true` and echoes `machineMaintenanceCostCents(machine)` (`:665-675`). No cash is charged until Night.
- **Engine mutation.** `applyMachineWear(machine, { hours, wearFactor, weather })` computes `baseWear = hours × wearFactor × 0.1`, `wearPoints = min(5, baseWear × weatherMultiplier)`, decrements condition, increments engine hours and recomputes resale (`machinery.ts:175-198`); `wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5` (`machinery-system.ts:218`), rounded breakdown probability capped at 0.6 after cold/neglect additions (`:204-217`). `rollBreakdown` uses seeded `machinery` stream (`machinery.ts:224-241`); on failure the machine is set `outOfService` with `readyTick` 2 or 5 days and the order paused (`:219-247,262-275`).
- **Scheduler / Night caller.** `runScheduledMaintenance` runs at Night (`machinery-system.ts:301-303,1139-1205`): if cash is short it clears the flag and emits `MAINTENANCE_DEFERRED`; otherwise it restores condition to 100, resets `lastServiceEngineHours`, posts `repairs`/`cash` and emits the maintenance notice. `completeReadyRepairs` clears breakdown downtime at Night (`:155`); `applyMachineOdometer` and `recordMachineDistanceKm` are realism_v1-only (`:304-306,980-986`).
- **Persisted state + invariants.** `engineHours`, `lastServiceEngineHours`, `condition`, `resaleValueCents`, `outOfService`, `readyTick`, `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` persisted; invariants check non-negative integer money and bounded machine ids (`invariants.ts:896-903`).
- **Observation / alert.** `get_machinery_status` exposes due-soon/due-now and parts/repair vendor status (`tools/registry/machinery.ts:239-300`); a `paused_operator` order with reason `machine breakdown` surfaces an alert naming both `repair_machine` and `activate_work_order` (`lat.md/tools.md:24`; `observe-alerts.ts:1499`).
- **Ledger / NAV settlement.** Maintenance cost `max(repairQuoteCents(fullBasis, gain,false)+12,000, machineMaintenanceCostCents(machine))` posts `repairs`/`cash` once (`machinery-system.ts:1147-1174+`); condition restoration raises `resaleValueCents` through the single condition-write site (`machinery.ts:286-298`), counted once in NAV (`scoring.ts:461-462`). No-km service in standard leaves 500 km unpriced (PP4-12).

Linked findings: PP4-06, PP4-12.
