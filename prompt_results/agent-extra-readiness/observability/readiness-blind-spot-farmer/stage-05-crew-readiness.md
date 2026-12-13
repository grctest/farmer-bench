# Stage 5 - Crew readiness

## Contract

Crew readiness should mirror the herd detail rather than being a coarse
summary: per hand, what is due, when, and which tool resolves it.

## What works (source-verified)

`CrewReadinessObservation` (`src/farmbench/engine/observe.ts:1473-1533`,
populated at `observe-views.ts:3934-4124`) is detailed, not coarse:

- identity and capacity: `role`, `skill`, `fatigue`, `morale`,
  `performance`, `shiftHours`, `hoursUsedToday`, `hourlyWageCents`,
  `noShowProb`;
- qualifications: `certifications`, `certAttempts`, `nextAttemptDay`,
  `qualifiedOperations`, `parlorQualified`, `stockChoresQualified`,
  `specialty` + note;
- duties: `dutyCount`, `overdueDutyIds`, `standingDuties` with `dueDay` and a
  validated `manage_workforce` hint, `dutyStatus`, `lastHoursWorked`;
- constraints: `injury`, `illness`, `managerId`, `directReports`, span,
  review settings, `activeLoad`/`queuedHauls`/`blockedHauls` (with reason
  codes and `activate_work_order`), CDL exemption, night exposure.

## What is broken or missing

- **R-02 (Medium):** `blockedCapabilities`/`alternatives`
  (`observe.ts:1520-1522`) are never populated, so a hand blocked by injury or
  a missing parlor gets no alternative path in readiness.
- **R-06 (Low):** `parlourCrew[*].withdrawalTicks` is read from the
  `herdCare` rows rather than from the herd's treatment clocks
  (`observe-views.ts:4696-4698`). It is correct today only because
  `herdCare` includes herds with treatments (`observe-views.ts:4133`); a
  change to that filter would silently zero a sale-blocking readout.
- `overdueDutyIds` and `standingDuties` are both capped at 8
  (`observe-views.ts:3970-3971,4076`) with no dropped-count disclosure; a hand
  with more duties shows a truncated picture.
- The owner-only `alternatives` field is the only readiness row that names a
  fallback tool, so the crew and herd rows are asymmetric.

## Evidence

| Claim | Source |
| --- | --- |
| Crew row fields | `observe.ts:1473-1533`; `observe-views.ts:3934-4124` |
| Dead alternative fields | `observe.ts:1520-1522`; no writers |
| Parlour coupling | `observe-views.ts:4696-4698,4133` |
| Silent duty truncation | `observe-views.ts:3970-3971,4076` |

Crew readiness in a seeded run: **not re-probed**.
