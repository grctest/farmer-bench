# Stage 7 — Wear, service and breakdown

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` persists hours and condition | `engine/machinery.ts#applyMachineWear:175-198`; Night caller `engine/machinery-system.ts:159-260,249`; completed-order caller `engine/scheduler/index.ts:1594-1609` | `source-verified` | Executed / Effective | Pass — wear points capped at 5, condition clamped 0..100, hours accumulate; resale recomputed in the same write via `withRecomputedResale:286-298` |
| Service due at 100 h; countdown truthful | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`, `#machineServiceOverdue:406-408`; status `tools/registry/machinery.ts:245-246`; alerts `engine/observe-alerts.ts:718` | `source-verified` | Observable | Pass — `100 − (engineHours − lastServiceEngineHours)`; Night service resets `lastServiceEngineHours` (`machinery-system.ts:1193`) |
| 500 km service interval live | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338`, `#recordMachineDistanceKm:1375-1390`; `engine/machinery-system.ts#applyMachineOdometer:973-988` | `source-verified` | Effective | Fail in `standard` — odometer is `realism_v1`-only; the 500 km trigger is unreachable in the persona ruleset (shared tractor seam `UT75-005`, `historical`) |
| Breakdown formula and 0.6 cap on a live tick | `engine/machinery.ts#breakdownHazard:201-211`; `engine/machinery-system.ts:204-227` (neglect uplift `:205-215`, cap `:216`) | `source-verified` | Executed / Effective | Pass — `min(0.25, 0.01+0.15·((100−c)/100)·min(1,h/10))` plus neglect/cold uplift capped at 0.6; `rollBreakdown` uses seeded `machinery` stream (`machinery.ts:224-241`) |
| Disclosed alert and pause on breakdown | `engine/machinery-system.ts:219-290` (`outOfService`, `readyTick`, `partsStatus`), pause reason `'machine breakdown'` at `:268-274`; `lat.md/tools.md:24` documents the recovery alert | `source-verified` / `committed-artifact` | Observable / Recoverable | Pass — `MACHINE_BREAKDOWN` notice maps to `repair_machine` (`engine/observe-alerts.ts:1495-1500`) |
| `runScheduledMaintenance` debits 2% of value + 12000¢ | `engine/machinery.ts#machineMaintenanceCostCents:166-172`; `engine/machinery-system.ts#runScheduledMaintenance:1139-1235` (parts `:1152-1155`, cost `:1161-1164`) | `source-verified` | Effective | **Fail** — actual cost is `max(repairQuoteCents(fullConditionValue, 100−condition) + 12000, 2% + 12000)`; for a condition-58 row hoe that is ~168000+12000¢, not 20000¢ (`RH-004`) |
| Insufficient cash defers safely | `engine/machinery-system.ts:1165-1188` | `source-verified` | Recoverable | Pass — clears `maintenanceScheduled`, emits `MAINTENANCE_DEFERRED`, no partial debit |

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (`action: schedule_maintenance`, `phase: E`, generated schema admits `machineId`); `get_machinery_status` (hours until service, maintenanceScheduled); `get_observation` deadline `DUE_SERVICE` → `schedule_maintenance` (`engine/observe-alerts.ts:1495-1520`).
- **Registration / availability:** `schedule_maintenance` single at `tools/registry/machinery.ts:637-678`; no availability predicate; phase E only.
- **Handler:** sets `maintenanceScheduled: true`, returns `machineMaintenanceCostCents(machine)` as a *quote only* (`:672`); real charge happens at Night.
- **Engine mutation:** `applyMachineWear` (condition, hours, resale) and `repairMachine` (`:1190-1195`) restoring to condition 100 and resetting service hours.
- **Scheduler / Night caller:** `createMachinerySystem` runs each tick (`engine/machinery-system.ts:144-376`); `runScheduledMaintenance` only when `clock.phase === 'night'` (`:301-303`); `applyMachineOdometer`/`applyMachineLayUp`/`applyMachineColdExposure` at `:305-309`.
- **Persisted state + invariants:** `machine.engineHours`, `lastServiceEngineHours`, `condition`, `resaleValueCents`, `maintenanceScheduled`, `outOfService`, `readyTick`; invariants check safe-integer money and condition 0..100.
- **Observation / alert:** `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`, `REPAIR_COMPLETED` notices (`:517-531,1175-1186,1221-1231`); `DUE_SERVICE` deadline.
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit at `:1196-1213`; NAV follows recomputed resale (`engine/scoring.ts:461-462`).
- **Callers / rollback / duplicates / units:** wear cap 5, hours non-negative, hazard bounded 0.25/0.6; duplicate scheduling refused (`MAINTENANCE_ALREADY_SCHEDULED` at `tools/registry/machinery.ts:658-664`).
- **Evidence class:** all `source-verified` except the `historical` cross-reference to the tractor audit.

## Finding references

- `RH-004` — maintenance cost formula materially larger than advertised (High).
- `RH-001` — free calibration condition gain undermines the service/wear clock (Critical).
