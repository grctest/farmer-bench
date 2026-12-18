# Stage 3 — Readiness visibility

**Question:** do herd and crew readiness values reach the observation, or stay
only in state?

**Verdict:** both reach the observation, but herd-care readiness is lossy
(OBS-02) and crew readiness hides availability (OBS-09).

## Contract

- `lat.md/tools.md#Observations`: "A compact `readiness` view reports each
  employed hand's role, skill, fatigue and certifications alongside per-herd
  care-due reasons, so delegation and daily chores do not need hidden-state
  lookups."
- `lat.md/livestock.md#Herds`: `get_herd_status` publishes each herd's
  ledger-derived care ages, neglect flag and reasons from
  `src/farmbench/engine/care.ts#careStatus`.
- `lat.md/machinery-labor.md#Labor`: `workerAvailable` gates assignment,
  including approved time off.

## Live chain

Herd care:

`src/farmbench/engine/state/types.ts#HerdState.livestock` →
`src/farmbench/engine/observe-views.ts` (`herdCare` block, filtering and mapping)
→ `src/farmbench/engine/observe.ts#buildObservation` (`readiness.herdCare:
herdCareWithDueDay(state, herdCare)`) → `Observation.readiness` →
`get_observation` and `cachedObservation`.

Crew:

`src/farmbench/engine/state/types.ts#FarmState.labour.workers` →
`src/farmbench/engine/observe-views.ts` `crewReadiness` block (employed hands
only) → `buildObservation` (`readiness.crew`, with `crewPayRampProjection`) →
same consumers.

## What reaches the observation

### Herd care (`HerdCareObservation`)

`herdId`, `due` (reason strings), `dueDay`, `dueYearIndex`, `beddingAgeDays`,
`neglected`, `withdrawalTicks`, `disease`, `housingHeadroom`, `diagnostics`,
`enablingTool`.

Rows are included when `careStatus.reasons` is non-empty, or health is below
70, or feed/water reserve is empty, or disease/treatments exist
(`src/farmbench/engine/observe-views.ts`).

`src/farmbench/engine/care.ts#careStatus` computes, but the observation does not
publish, `lastFedDays`, `lastWaterDays`, `lastVetDays` and
`lastInspectionDays` (`hasLedger` and `healthPenaltyPerDay` are also dropped).

### Crew (`CrewReadinessObservation`)

`workerId`, `role`, `skill`, `fatigue`, `certifications`, `certAttempts`,
`nextAttemptDay`, `spendLimitCents`, `qualifiedOperations`, `managerId`,
`morale`, `performance`, `payAccruedCents`, `withheldPayCents`, `specialty`,
`stockChoresQualified`, `dutyCount`, `overdueDutyIds`, `lastHoursWorked`,
`nightExposureCount`, `nightWorkExposure`, `dutyStatus`, `standingDuties`,
`parlorQualified`, `hourlyWageCents`, `noShowProb`, `hoursUsedToday`,
`shiftHours`, `cdlExemptMiles`, `activeLoad`, `queuedHauls`, `blockedHauls`,
`payrollOverdueDays`, `rampDaysRemaining`, `directReports`, `spanUsed`,
`spanLimit`, `reviewThreshold`, `autoVerify`, `taskReviewScore`, plus the
spread `injury`/`illness` and `crewPayRampProjection`.

## What is broken or missing

### OBS-02 (High) — herd-care timing collapses

`src/farmbench/engine/observe.ts#herdCareWithDueDay` takes the minimum due day
across all reasons and publishes one scalar. `CARE_DUE_INTERVAL_DAYS` covers
only `feed`, `water`, `bedding`, `vet`, `inspection`; `pen_cleaning_due`,
`feed_reserve_empty` and `water_reserve_empty` default to today. Overdue work
(feed with an old stamp) and work due today (empty reserve) are indistinguishable,
and a row with only an unmapped problem (health < 70) gets no due day at all.

`HerdCareObservation.due` also uses tokens that are not valid
`husbandry_task` tasks: `inspection` vs `inspect`, `pen_cleaning_due` vs
`clean`/`pen_cleaning` (`src/farmbench/engine/care.ts#CARE_TASKS`).

**Fix:** publish per-reason `{reason, dueYearIndex, dueDay, overdueDays, task,
enablingTool}` rows and the four care ages from `careStatus`.

### OBS-09 (Medium) — crew availability is missing

`src/farmbench/engine/labor.ts#workerAvailable` rejects a hand on approved time
off (`timeOffDays > 0`) and one at the fatigue cutoff. `CrewReadinessObservation`
publishes fatigue but not `timeOffDays`, `available` or a reason. A worker on
leave looks assignable. The row also has no enabling tool for its blockers
(fatigue → `rest_worker`, pay → `pay_payroll`, duties → `manage_workforce`);
only its standing-duty entries do.

**Fix:** add `available`, `unavailableReason`, `timeOffDays` and a row-level
`enablingTool`.

### OBS-13 (Low) — crew `illness` is shipped but undeclared

The `crewReadiness` builder spreads `worker.illness`, but
`CrewReadinessObservation` has no such member; likewise the declared
`blockedCapabilities`/`alternatives` are never produced.

**Fix:** declare or remove.

## Seeded opening (static derivation)

`src/farmbench/engine/scenario.ts#LIVESTOCK` opens with one layer herd `H-001`
(head 60, `feedReserveKg: 0`, `waterReserveL: 0`, no care ledger, health 100),
and the opening state has no `labour` key.

- `careStatus(H-001)` therefore returns reasons
  `['feed_reserve_empty', 'water_reserve_empty']` (both are unmapped in
  `CARE_DUE_INTERVAL_DAYS`), so `herdCareWithDueDay` publishes `dueDay = 1` on
  day 1 and `dueDay = today` on every later day, forever, with
  `beddingAgeDays: null`. The row never becomes overdue and never advances.
- `readiness.crew` is empty and `crewHired` is 0; `crewHint` points the agent at
  hiring instead.

This is the concrete seeded-run behaviour the prompt's "suspected seam"
predicted, derived without executing the simulation.
