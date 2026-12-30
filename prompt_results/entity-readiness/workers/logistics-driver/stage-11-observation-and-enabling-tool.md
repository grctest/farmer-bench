# Stage 11 — Observation, status and the next enabling tool

## Scope

`buildObservation` / `runTick` disclose logistics-driver role, skill,
CDL/exemption, wage, fatigue, hours, fuel, load status, queue position and
blocked hauls, and the tool surfaces the next enabling action (certify, reduce
load, refuel, reassign, wait out queue). Alerts name the exact gate that closed
and no hidden state is required to recover.

## What is disclosed today

Per worker (`observe-views.ts` crew view): `role`, `skill`, `certifications`,
`certExamPassProbabilities`, `specialty`, `cdlExemptMiles`, `hourlyWageCents`,
`fatigue`, `hoursUsedToday`, `shiftHours`, `noShowProb`, `performance`,
`resignationRisk`, `morale`, `activeLoad` (`orderId`, `bushels`, `weightLb`,
`dest`, `usableFuelL`), `queuedHauls`, `blockedHauls`, `qualifiedOperations`.

Elevator slice: `queueWaitHours`, `queueDays`, `queueCostCentsPerHour`,
`handlingCentsPerBu`, `freightCentsPerKm`.

## Gaps

| Item | Status | Evidence |
|---|---|---|
| Next enabling tool on compliance rejection | `reduce_bushels`/`reschedule` unregistered | LOG-03 |
| Next enabling tool on blocked haul | hardcoded `activate_work_order` | LOG-08 |
| Queue wait on active load | absent from `activeLoad` | LOG-08 |
| Certification enabling path | `manage_workforce` + `certExamPassProbabilities` | pass |
| Refuel enabling path | `usableFuelL`, `FUEL_EMPTY` → `refuel` | pass |
| Reassign path | `delegate_work_order` after no-show | pass |

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Role/skill/wage/fatigue/hours disclosed | crew view | source-verified | Pass |
| CDL/exemption disclosed | `cdlExemptMiles` | source-verified | Pass |
| Load weight/status/fuel disclosed | `activeLoad` | source-verified | Pass |
| Blocked hauls named | `blockedHauls` | source-verified | Pass |
| Queue position/wait disclosed | elevator slice only | source-verified | Partial |
| Next enabling tool correct | partly hardcoded/unregistered | source-verified | **Fail — LOG-03/08** |

**Stage verdict: Partially functional (actionable-hint gaps).**
