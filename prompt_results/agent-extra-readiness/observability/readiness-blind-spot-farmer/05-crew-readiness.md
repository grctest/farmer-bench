# Stage 5 - Crew readiness

**Question:** does crew readiness mirror the herd detail, or is it only a
coarse summary?

**Verdict: PARTIAL.** Crew rows are detailed per worker, but they do not mirror
herd care: no herd link, no care-task qualification, and the declared alert
field is dead (M2, M3, L3).

## Design-doc expectations

- `lat.md/tools.md` (Observations): readiness reports "each employed hand's
  role, skill, fatigue and certifications" so "delegation and daily chores do
  not need hidden-state lookups".
- `lat.md/scheduler.md` (Supervisor hierarchy): chore tools appear once an
  employed worker exists; delegation and review are phase-bounded.
- `lat.md/machinery-labor.md` describes worker availability and specialties.

## Evidence

`src/farmbench/engine/observe-views.ts#crewReadiness` (4571-4747) publishes per
employed worker: role, skill, fatigue, certifications, certification attempts,
spend limit, specialty, `stockChoresQualified`, duty counts, `overdueDutyIds`,
standing duty rows, duty status, hours, wage, no-show probability, shift hours,
CDL miles, active/queued/blocked hauls, injury/illness, `qualifiedOperations`,
org data and review data. `CrewReadinessObservation` is observe.ts:1767-1826.

## What works

- The row is rich and state-derived: qualifications come from
  `operatorQualifiedForOperation`, duties from the persisted roster, hauls from
  live work orders.
- `crewPayRampProjection` fills accrued/withheld pay and payroll ramp fields
  (observe-alerts.ts:4342-4352, applied observe-views.ts:4626-4631).
- The dairy `parlourCrew` view does link herds to qualified milkers
  (observe-views.ts:5352-5380) - the one mirror that exists.

## What is broken or missing

- **No herd link.** `HerdCareObservation` has no assignee; `StandingDutyRecord`
  has `herdId` (workforce.ts:136-145) but the observation projection drops it
  (observe-views.ts:4714-4728).
- **No care-task qualification.** `stockChoresQualified` only maps
  `SPECIALTY_TASK_REQUIREMENTS` task kinds for a `stockperson`
  (observe-views.ts:4586-4594); it ignores
  `SKILL_REQUIRED_FOR_CARE_TASK`/`SPECIALTY_FOR_CARE_TASK`
  (workforce.ts:103-131) and the `milker` requirement
  (task-assignments.ts:447-456).
- **Dead fields.** `CrewReadinessObservation.alerts` (observe.ts:1916-1922)
  and `note` are never set by the builder.
- **Duty due dates.** `dueDay` has no `dueYearIndex` and is off by one at the
  year boundary (`due=365` renders year 1 day 0); the herd-care helper is
  correct and tested (observe.ts:3842, `tests/unit/engine/enh-slice-12.test.ts`).
- **Silent caps.** `overdueDutyIds` and `standingDuties` slice to eight with no
  dropped count (observe-views.ts:4598-4607, 4714-4728).
- **Empty at opening.** No hands are employed, so `readiness.crew` is `[]`
  while `readiness.herdCare` already lists H-001; the owner, who can do the
  chores, is in a separate `owner` field with no chore link.

## Fix

Join the two views in `observe-views.ts`: carry `herdId`, compute per-care-task
qualified hands with the workforce maps (including the owner), publish
`dueCare` per worker, fix the due-date conversion with a shared helper, and
populate or remove `alerts`. See [findings-and-fixes.md](findings-and-fixes.md)
M2, M3, L3.
