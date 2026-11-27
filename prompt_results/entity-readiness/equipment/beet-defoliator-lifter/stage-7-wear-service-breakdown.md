# Stage 7 — Wear, service and breakdown

**Stage verdict:** Partially functional (`BDL-005`, `BDL-008`, `BDL-009`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyMachineWear = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`, persists hours and condition | `engine/machinery.ts#applyMachineWear:175-198`, `#weatherWearMultiplier:95-118`, `#withRecomputedResale:286-298` | `source-verified` | Executed | Pass (formula live in `createMachinerySystem`) |
| Service at 100 engine-hours with `machineHoursUntilService` countdown | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`; readout at `tools/registry/machinery.ts:245-246`, `observe-views.ts:1020-1043`, `shop.ts:209` | `source-verified` | Observable | Pass |
| 500 km service element | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338`, `#recordMachineDistanceKm`; `engine/machinery-system.ts#applyMachineOdometer:973-988` gated to `realism_v1`; `machineServiceOverdue:406-408` is hours-only | `source-verified` | Effective | Partial — `BDL-008` (Medium) |
| `runScheduledMaintenance` debits 2% of machine value + 12,000¢ and restores condition | `engine/machinery.ts#machineMaintenanceCostCents:166-172` (0.02 + 12,000); `engine/machinery-system.ts#runScheduledMaintenance:1139-1234` (`costCents` at `:1151-1164`, post at `:1196-1213`) | `source-verified` | Settled | Pass — note the actual charge is `max(parts+fee, basis-based cost)`, not exactly 2%+12,000 for worn machines |
| `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`, capped at 0.6 on live tick | `engine/machinery.ts#breakdownHazard:201-211`; `engine/machinery-system.ts:204-217` (cap `min(0.6, probability)` and neglect uplift), `#rollBreakdown:224-240` | `source-verified` | Executed | Pass |
| Breakdown alert and non-destructive recovery | `engine/machinery-system.ts:229-247,262-290` pauses order with `machine breakdown`; `engine/observe-alerts.ts:1499` maps `MACHINE_BREAKDOWN` → `repair_machine`; `tools/registry/machinery-repair.ts` returns to service via `readyTick` | `source-verified` | Recoverable | Pass |
| **The set itself is not the machine that accumulates wear** | `fuelCapacityFor` null → no tank; binding goes to tractor or first sorted machine (`bindRunnableCropWorkOrder:286-326`); wear/hours applied only to `order.machineId` (`machinery-system.ts:159-260`) | `source-verified` | Effective | **Fail — `BDL-005` / `BDL-009`** |
| Overdue service does not block field work; it only raises hazard | `machineHoursUntilService` used by observation/shop only; no gate in activation/capability | `source-verified` | Reachable | Partial (documented proxy) |

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (action `schedule_maintenance`, phase E, generated schema `machineId`, `dry_run`) sets `maintenanceScheduled`; `get_machinery_status` exposes `hoursUntilService`, `condition`, `outOfService`; `repair_machine` schema from `input-schema-fallbacks.json#repair_machine` (`conditionGain`, `express`, `vendor`, `workerId`).
- **Registration / availability predicate:** `schedule_maintenance` registered once at `tools/registry/machinery.ts:636-679`; no phase/state predicate beyond `E`.
- **Handler:** `schedule_maintenance.invoke` checks machine exists, rejects duplicate schedule, stamps `maintenanceScheduled: true`.
- **Engine mutation:** night `runScheduledMaintenance` restores `condition` to 100, resets `lastServiceEngineHours`, clears flag, posts `repairs`/`cash`, emits `MAINTENANCE_COMPLETED` or `MAINTENANCE_DEFERRED`.
- **Scheduler / Night caller:** `createMachinerySystem.run` applies wear/hazard/fuel on every progressed order (`:159-260`); night branch runs maintenance, odometer, lay-up and cold exposure (`:301-309`).
- **Persisted state + invariants:** `engineHours`, `lastServiceEngineHours`, `condition`, `resaleValueCents`, `outOfService`, `readyTick`, `coldExposureCount` are persisted; `withRecomputedResale` is the single condition-write site; integer cents and hours at invariants.
- **Observation / alert:** `machine:mud`, `machine:cold_start`, `MAINTENANCE_DEFERRED`, breakdown pause alerts carry enabling tools (`repair_machine`, `activate_work_order`, `refuel`).
- **Ledger / NAV settlement:** wear cost posted per order (`postWorkOrderCosts:1230-1246`); service posts once at night; repair posts `repairs`/`cash`; NAV reads `resaleValueCents` once.
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `MAINTENANCE_ALREADY_SCHEDULED`, insufficient-cash deferral all non-destructive; no caller-controlled wear multiplier; weather multipliers read from state. Source-only.

## Finding references

- `BDL-005` — set outside the live wear/fuel/cold regime (High).
- `BDL-008` — 500 km interval realism-only (Medium).
- `BDL-009` — wear attribution order-dependent (Medium).
