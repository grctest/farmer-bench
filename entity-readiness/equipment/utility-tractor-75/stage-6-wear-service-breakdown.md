# Stage 6 — Wear, service and breakdown

**Stage verdict:** Partially functional. Wear, grounding, breakdown hazard and recovery are live; the 100-hour service is observable with a manual Night remediation and rising hazard, but the 500 km service element is unwired in `standard`. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Service at 100 engine-hours | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163` | `source-verified` | Observable | Pass — hours-until-service exposed by status (`tools/registry/machinery.ts:245-246`) and deadline (`engine/observe-alerts.ts:717-728`) |
| Service at 500 km | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338`, `#machineServiceOverdue:406-408`, `#recordMachineDistanceKm:1375-1390` | `source-verified` | Executed / Effective | **Fail** — `MACHINE_SERVICE_DISTANCE_KM`/`machineServiceOverdue` have no callers; odometer accumulates only under `realism_v1` (`:1375-1389`, `engine/machinery-system.ts#applyMachineOdometer:973-988`) (`UT75-005`) |
| `machineMaintenanceCostCents` = 2% value + 12000¢ | `engine/machinery.ts:152-153,166-172` (`PROVISIONAL_SERVICE_PARTS_RATE 0.02`, `PROVISIONAL_SERVICE_FEE_CENTS 12_000`) | `source-verified` | Effective | Pass — uses `purchaseCostCents ?? resaleValueCents` |
| `breakdownHazard` = `min(.25, .01 + .15 × ((100−condition)/100) × min(1, hours/10))`; system cap .6 | `engine/machinery.ts#breakdownHazard:201-211`; `engine/machinery-system.ts:204-217` (`Math.min(0.6, probability)`) | `source-verified` | Effective | Pass — base cap .25, neglect uplift + cold risk capped .6 |
| Breakdown sets `outOfService`, ready in 2 days (5 if condition <20), pauses bound orders | `engine/machinery-system.ts:219-248` (`readyTick` `:235-238`), `:262-275` (`pauseWorkOrder(..., 'machine breakdown')`) | `source-verified` | Executed / Observable | Pass — `MACHINE_BREAKDOWN` notice → `repair_machine` enabling tool (`engine/observe-alerts.ts:1499`) |
| `schedule_maintenance` actionable recovery | `tools/registry/machinery.ts:639-678`; Night executor `engine/machinery-system.ts#runScheduledMaintenance:1139-1235` | `source-verified` | Executed / Recoverable | Pass — posts repairs/cash once, restores condition to 100, resets `lastServiceEngineHours`, clears `outOfService`; defers with `MAINTENANCE_DEFERRED` if cash short |
| Repair restores service automatically after downtime | `engine/machinery-system.ts#completeReadyRepairs:493-533` | `source-verified` | Durable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (`action: schedule_maintenance`, `phase E`, schema admits `machineId`/`machine_id`); `get_machinery_status` (hours until service, maintenanceScheduled, grounded); `repair_machine` (stage 7).
- **Registration / availability:** `schedule_maintenance` single entry at `tools/registry/machinery.ts:637-678`; no availability predicate.
- **Handler:** above; rejects `UNKNOWN_MACHINE` and `MAINTENANCE_ALREADY_SCHEDULED` without mutation.
- **Engine mutation:** `machine.maintenanceScheduled = true`; at Night `repairMachine(machine, 100-condition, 0)` + reset fields (`machinery-system.ts:1190-1195`).
- **Scheduler / Night caller:** `createMachinerySystem` computes hazard each tick (`:204-228`); `runScheduledMaintenance` only at `clock.phase === 'night'` (`:301-303,1139-1235`); `completeReadyRepairs` each tick (`:155`).
- **Persisted state + invariants:** `machine.engineHours`, `lastServiceEngineHours`, `condition`, `outOfService`, `readyTick`, `maintenanceScheduled`; `assertConditions` validates `lastServiceEngineHours <= engineHours` (`invariants-extra.ts:651-655`).
- **Observation / alert:** `DUE_SERVICE`/`shop:due_service` deadline with `schedule_maintenance` (`observe-alerts.ts:717-728`); `MACHINE_BREAKDOWN` notice → `repair_machine` (`:1499`); `MAINTENANCE_COMPLETED`/`MAINTENANCE_DEFERRED` notices (`machinery-system.ts:1221-1231,1175-1185`).
- **Ledger / NAV settlement:** scheduled service posts `repairs` debit / `cash` credit once (`machinery-system.ts:1196-1213`); condition restoration recomputes `resaleValueCents` via `repairMachine`→`withRecomputedResale` (`engine/machinery.ts:243-253,286-298`) → NAV machinery bucket.
- **Callers / rollback / duplicates / units:** `breakdownHazard` rejects non-finite/negative hours (`machinery.ts:202-206`); `readyTickAfterDays` integer-safe (`machinery.ts:644-653`); duplicate schedule guarded; no caller-controlled hazard/cost; single registration.

## Finding references

- `UT75-005` — 500 km service interval is a dead helper; 100-hour service is not a hard gate (Medium).
- `UT75-012` — breakdown wear branch hardcodes `wearFactor: 2` and cold-exposure bypasses the canonical write site (Low).
