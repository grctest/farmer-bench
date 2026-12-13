# Stage 11 - Observation, status and the next enabling tool

Stage verdict: **Partially functional**.

The crew observation reports the driver's role, skill, wage, certifications, specialty, fatigue, hours and load/fuel/queue status, and blocked hauls carry the exact code and enabling tool. CDL/exemption status is not reported, and the queue position is only a queued-bushel count.

## Trace

| Field | Evidence (source-verified) |
|---|---|
| Crew fields | [[src/farmbench/engine/observe-views.ts]] 4056-4110: `role, skill, fatigue, certifications, certAttempts, nextAttemptDay, specialty, hourlyWageCents, noShowProb, hoursUsedToday, shiftHours, qualifiedOperations, activeLoad, queuedHauls, blockedHauls, cdlExemptMiles`. |
| Blocked haul codes | `AXLE_FROST_LIMIT`, `GVW_BREACH`, `PAYLOAD_EXCEEDED`, `REGULATORY_BLOCK`, `WORK_ORDER_PAUSED` with `enablingTool: activate_work_order` (observe-views.ts:4030-4055). |
| Fuel | `usableL` from `lowFuelReserveObservation` on the active load and the machinery reserve rows (observe.ts:228-246). |
| CDL | `cdlExemptMiles` is published; the driver's CDL certificate is visible only through the generic `certifications` list. |
| Queue | `queuedHauls[{orderId,bushels,dest,status}]` - no queue position or wait hours. |

## Findings

- **LOG-03 (Medium)** - no wait-hours or position is disclosed for a queued haul.
- **LOG-06 (Low)** - the activation rejection for a missing specialty omits `enablingTool`, so the observation cannot point at `manage_workforce` in that path.
- Confirmations: every blocked haul names an enabling tool; recovery needs no hidden state.
