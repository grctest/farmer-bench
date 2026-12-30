# 05 — Observable and recoverable

Gate: observations, status tools, alerts, deadlines and opportunities disclose
state, prerequisites and the next enabling tool; rejection codes are specific
and non-destructive; retry/recovery flows work.

## What the agent can see

`buildObservation(...).readiness.crew[]` (per hired hand) publishes `role`,
`skill`, `fatigue`, `hourlyWageCents`, `shiftHours`, `hoursUsedToday`,
`certifications`, `certExamPassProbabilities`, `specialty`, `cdlExemptMiles`,
`noShowProb`, `activeLoad` (`bushels`, `weightLb`, `dest`, `usableFuelL`),
`queuedHauls`, `blockedHauls`, `qualifiedOperations`, `performance`,
`resignationRisk`, `morale`, `managerId`.

The elevator slice publishes `queueWaitHours`, `queueDays`, `queueCostCentsPerHour`,
`handlingCentsPerBu`, `freightCentsPerKm`.

Rejections seen: `WAGE_OUT_OF_BAND`, `SLOT_REQUIRED`, `PAYLOAD_EXCEEDED`,
`SPRING_FROST_AXLE_LIMIT`/`AXLE_FROST_LIMIT`, `GVW_BREACH`, `PPE_REQUIRED`,
`SPECIALTY_REQUIRED`, `INSUFFICIENT_SKILL`, `REGULATORY_BLOCK`,
`FUEL_RESERVE_INSUFFICIENT`, `FUEL_EMPTY`, `NO_CAPABLE_EQUIPMENT`,
`DELIVERY_DEFERRED`, `NOT_AT_ELEVATOR`.

## Gaps

| Problem | Evidence | Impact |
|---|---|---|
| blocked hauls hardcode `enablingTool: 'activate_work_order'` | source-verified (observe-views.ts ~7169) | agent must guess reassign/refuel |
| compliance code names unregistered `reduce_bushels`/`reschedule` | source-verified (scheduler/index.ts 418–476) | dead hint (LOG-03) |
| activeLoad omits queue wait | source-verified (observe-views.ts 7112) | must consult elevator slice separately |
| pause reason regex maps unknown reasons to `WORK_ORDER_PAUSED` | source-verified | acceptable fallback |

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Driver attributes disclosed | `observe-views.ts` crew view | source-verified | Pass |
| Load weight/fuel disclosed | `activeLoad` | source-verified | Pass |
| Queue wait exposed | elevator slice; missing on activeLoad | source-verified | Partial (LOG-08) |
| Specific rejection codes | activation + scheduler | source-verified | Pass |
| Rejection non-destructive | freight/booking returned unconsumed | source-verified | Pass |
| Next enabling tool accurate | hardcoded/unregistered | source-verified | **Fail — LOG-03/LOG-08** |
| Recovery path exists | `cancel_work_order`, reselect booking, `refuel`, `delegate_work_order` | source-verified | Pass (discoverable) |

**Gate result: Observable and recoverable, with incomplete next-tool guidance.**
