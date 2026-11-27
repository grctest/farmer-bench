# Stage 7 — Wear, service and breakdown

**Stage verdict:** Functional. All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; hours and condition persisted | `engine/machinery.ts#applyMachineWear:175-198`, `#weatherWearMultiplier:95-118`; `withRecomputedResale:286-298` | `source-verified` | Executed / Durable | Pass |
| Service due at 100 engine-hours; `machineHoursUntilService` counts down truthfully | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`, `#machineServiceOverdue:405-408` | `source-verified` | Observable | Pass. 500 km is truck-only (`MACHINE_SERVICE_DISTANCE_KM:338`; odometer `realism_v1`-only), correctly not invented for the trailed lifter |
| `runScheduledMaintenance` debits 2% of machine value + 12,000¢ (and a condition-restoration parts charge) and restores condition/hours | `engine/machinery.ts#machineMaintenanceCostCents:166-172`; `engine/machinery-system.ts#runScheduledMaintenance:1139-1234` (parts `:1151-1164`, cash guard `:1165-1188`, restore `:1190-1195`, posting `:1196-1213`) | `source-verified` | Settled | Pass — cost ≥ `2% + 12000`, with an additional published-parts charge |
| `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; combined probability capped at 0.6 on a live tick | `engine/machinery.ts#breakdownHazard:201-211`; `engine/machinery-system.ts:204-217` (neglect/cold uplift, `Math.min(0.6, ...)`) | `source-verified` | Executed | Pass |
| Breakdown pauses the work order with a disclosed recovery path; parts status and ready tick persist | `engine/machinery-system.ts:219-290`; `engine/observe-views.ts:2068-2099` names `repair_machine` + `activate_work_order`; `engine/observe-alerts.ts:716-721` service alert | `source-verified` | Observable / Recoverable | Pass |
| Stone ingestion raises hazard | no condition write in `crop-completion.ts:1305-1347` or `harvest.ts#applyHarvestDowntime:357-373` | `source-verified` | Effective | **Fail — `PH2-005` (High)**: cash and a no-op readyTick only |

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (action `schedule_maintenance`, phase `E`, schema admits `machineId`), `get_machinery_status` (hours until service, grounded); `repair_machine` (stage 8).
- **Registration / availability predicate:** `machineryToolEntries:636-678` for maintenance; provider-visible; phase E only; no state predicate.
- **Handler:** `schedule_maintenance` sets `maintenanceScheduled` once; the night system performs the actual service and ledger post.
- **Engine mutation:** `applyMachineWear` via scheduler on completion (`scheduler/index.ts:1597-1608`) and every machinery tick (`machinery-system.ts:232,249`); `runScheduledMaintenance` restores condition, clears schedule, resets `lastServiceEngineHours`.
- **Scheduler / Night caller:** `createMachinerySystem.run` (night branch `:301-309`) calls maintenance then lay-up/cold exposure; scheduler posts wear costs on progress.
- **Persisted state + invariants:** `engineHours`, `lastServiceEngineHours`, `condition`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`; invariants `invariants.ts:896-905`.
- **Observation / alert:** `shop:due_service` alert, `MAINTENANCE_COMPLETED` / `MAINTENANCE_DEFERRED`, breakdown pause alert with enabling tools.
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit; resale recomputed from the stable full-condition basis (`machinery.ts#fullConditionValueCents:256-263`).
- **Callers / rollback / duplicates / units:** `MAINTENANCE_ALREADY_SCHEDULED` non-destructive; insufficient cash defers without partial state; source-only.

## Finding references

- `PH2-005` — stone damage not wired to condition/hazard (High).
