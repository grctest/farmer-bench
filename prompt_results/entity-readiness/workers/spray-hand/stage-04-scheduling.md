# Spray-hand stage 4 — Scheduling, capacity and fatigue

**Result: Partial.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| `setStandingDuty` places worker on right days with rotation | `workforce.ts#setStandingDuty` :343–413; `#advanceStandingDuties` :693–852 rotates by per-duty completion count | source-verified |
| Spray duty books certified rotation | `workforce.ts#setSprayStandingDuty` :422–505 (requires skill ≥0.6 and seam specialty `spray_hand`, `workerAvailable`, shift cap) | source-verified |
| `workerAvailable` respects duty, hours, fatigue | `labor.ts#workerAvailable` :499–509; `#workerWithinDailyShiftCap` :556–567; `workforce.ts#workerCommittedToSprayDuty` :512–524 | source-verified |
| Night advances rest/availability | `labor-system.ts#createLaborSystem` (fatigue recovery :747, illness/injury decrement :713–727), `runNightDomainPasses` :520,628,1174; `tick.ts#runTick` labor slot | source-verified |
| Double-booking refused | `operatorQualifiedForOperation` :320–322; `TRUCK_DOUBLE_BOOKING_CODE` analog for machines (`machinery.ts`) | source-verified |
| Fatigue/overtime changes reliability/injury | `labor-system.ts#dailyLaborCycle` :164–196 (1.5× cap), `safety-system.ts#safetyIncidentRate`, `heatInjuryFactor` | source-verified |
| Over-capacity queues with activation path | `registry-work-orders.ts#maybeActivateCropWorkOrder`, code `QUEUED` + `enablingTool: activate_work_order` | source-verified |
| **Spray duty hours/pay booked** | `advanceSprayStandingDuties` :596–691 records no hours; `dutyHoursForWorkerOnDay` :948 reads only care duties; `labor-system.ts:667–681` duty hours from that one function | source-verified — **SPRAY-07b** |

## Trace

`setSprayStandingDuty` → `state.extendedSystems.sprayStandingDuties` → Night `advanceStandingDuties` → `advanceSprayStandingDuties` rotates `roundCount`, rolls attendance via `noShowProbFor`, docks reliability/morale and emits `DUTY_NO_SHOW`/`DUTY_LATE`. Capacity reservation reads `dutyHoursReservedForState` (care duties only) and `workerCommittedToSprayDuty` at dispatch. Residual gap: spray duty completions never reach the day-scoped hour ledger that drives pay and fatigue, so a rostered spray shift is a capacity/payroll phantom.
