# Stage 6 — Wear, service and breakdown

**Stage verdict:** Functional. Service at 100 engine-hours, 2% + 12,000¢ maintenance cost, capped breakdown hazard, out-of-service downtime of 2 days (5 if condition <20), bound-order pausing and Night `schedule_maintenance` recovery are all source-wired. The 500 km branch is documented as truck/realism-only (`SL-011`). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Service triggers at 100 engine-hours | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`, `#machineServiceOverdue:406-408`; `machinery-system.ts:1151-1164` | source-verified | Effective | Pass |
| 500 km branch | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338` (comment `:405`), `#recordMachineDistanceKm:1375-1390` (realism-only), `machinery-system.ts#applyMachineOdometer:973-988` | source-verified | Effective | **Partial** (`SL-011`) — loader never accumulates road km in `standard` |
| Maintenance cost 2% of value + 12,000¢ | `engine/machinery.ts#machineMaintenanceCostCents:166-172` (`PROVISIONAL_SERVICE_PARTS_RATE:152`, `PROVISIONAL_SERVICE_FEE_CENTS:153`) | source-verified | Effective | Pass |
| `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1,hours/10))`, effective cap 0.6 under neglect/cold | `engine/machinery.ts#breakdownHazard:201-211`; `engine/machinery-system.ts:204-217` (uplifts at `:205-215`, `Math.min(0.6, ...)` at `:216`) | source-verified | Effective | Pass |
| Breakdown sets outOfService, ready in 2 days (5 if condition <20), pauses bound work | `engine/machinery-system.ts:219-248` (`readyTickAfterDays` at `:235-238`); `machine-capability.ts:74-92`; work-order pause `:262-275`; `completeReadyRepairs:493-531` | source-verified | Executed / Recoverable | Pass |
| `schedule_maintenance` is actionable recovery | `tools/registry/machinery.ts#schedule_maintenance:639-677` (phase E); `machinery-system.ts#runScheduledMaintenance:1139-1235` (Night, `:301-303`) | source-verified | Observable / Executed | Pass |
| Calibration/neglect can raise failure odds | `machineryNeglectUpliftPct:416-426`, `machineryNeglectUpliftWithLedger:1332-1356`, `coldStartFailureRisk` added at `machinery-system.ts:215` | source-verified | Effective | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (`action: schedule_maintenance`, `phase: E`, generated schema `machineId` — `input-schema-fallbacks.json#schedule_maintenance`); `get_machinery_status` exposes `hoursUntilService`, `maintenanceScheduled`, `outOfService`, `readyTick`, `partsStatus`, `condition` (`machinery.ts:239-258`). Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** one entry (`tools/registry/machinery.ts:639-678`, `registry.ts:380-441`); phase E; no hidden state predicate; `MAINTENANCE_ALREADY_SCHEDULED` guards duplicates.
- **Handler:** `schedule_maintenance` finds the machine, sets `maintenanceScheduled: true`, returns `costCents: machineMaintenanceCostCents(machine)` and `scheduledFor: 'night'` (`:645-675`); rejection `UNKNOWN_MACHINE` is non-destructive.
- **Engine mutation:** `machine.maintenanceScheduled`; on Night, `runScheduledMaintenance` restores condition to 100, resets `lastServiceEngineHours`, clears `outOfService`, clears the flag (`machinery-system.ts:1190-1195`), and posts `repairs`/`cash` (`:1196-1213`). `completeReadyRepairs` clears `outOfService` when `readyTick` elapses (`:493-531`).
- **Scheduler / Night caller:** `createMachinerySystem.run` runs wear + breakdown every tick (`:159-260`); `runScheduledMaintenance` gated by `clock.phase === 'night'` (`:301-303`); Night composer in `engine/tick.ts#CANONICAL_SYSTEM_ORDER:30,35`.
- **Persisted state + invariants:** `condition`, `engineHours`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `repairTimeDays` persist; invariant hub bounds money and machine ids (`invariants.ts:795,896-906`).
- **Observation / alert:** `shop:due_service` deadline with `schedule_maintenance` enabling tool (`observe-alerts.ts:717-728`); `REPAIR_COMPLETED` / `MAINTENANCE_COMPLETED` notices (`machinery-system.ts:517-531,1221-1231`); `MAINTENANCE_DEFERRED` on insufficient cash (`:1175-1186`).
- **Ledger / NAV settlement:** parts computed from `fullConditionValueCents` and fixed fee from `machineMaintenanceCostCents`, posted once at Night with cash derived from ledger; condition restoration recomputes resale via `repairMachine` → `withRecomputedResale`.
- **Callers / rollback / duplicates / units:** `breakdownHazard` live at machinery-system.ts:204; `rollBreakdown` seeded by `machinery` stream (`rngPhaseCoordinate`), so repeatable by seed; no caller-supplied hazard; `readyTickAfterDays` requires whole days (`:645-653`).

## Finding references

- `SL-011` (Low) — 500 km service trigger is trucks/realism-only; loader has no distance seam in `standard`.
