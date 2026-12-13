# Stage 11 - Observation, status and the next enabling tool

Stage verdict: **Partially functional**.

The observation surface publishes the worker's role, skill, specialty, duty status, standing duties,
night exposure, bedding age and the enabling tool for recovery. Two states remain hidden: a departed
assignee's no-show loop, and the fact that a due duty will not charge its supply cost.

## Trace

| Field | Evidence (source-verified) |
|---|---|
| Crew readiness | [[src/farmbench/engine/observe-views.ts]] 3934-4110 builds one entry per *employed* worker: `workerId, role, skill, fatigue, morale, certifications, specialty, stockChoresQualified, dutyCount, overdueDutyIds, standingDuties[{id, task, intervalDays, dueDay, enablingTool}], dutyStatus, lastHoursWorked, nightExposureCount, nightWorkExposure, hourlyWageCents, noShowProb, shiftHours, parlorQualified, injury, illness, qualifiedOperations, directReports`. |
| Herd side | `beddingAgeDays`, `beddingStale`, `care.reasons` - observe-views.ts 3597-3623, 4158; observation type at observe.ts:1500-1520, 1640-1641. |
| Alerts | `standingDutyAlerts` (workforce.ts:824-848) merged into observation alerts via observe-views.ts:450. |
| Next enabling tool | `enablingTool` on each standing duty (`manage_workforce`), `OVERDUE` alerts, `DUTY_UNAVAILABLE` message names the blocker code and tool (workforce.ts:703-710). |
| Capacity readout | `get_action_capacity` publishes `choreHoursByOperator`, `dutyHoursReserved`, `choreHoursReserved` (registry/scheduler.ts:276-282). |

## Findings

- **LW-02 (Medium)** - a duty assigned to a worker who has left employment disappears from
  `crewReadiness` (employed filter) while the duty keeps generating no-shows; the roster gap is
  only visible through `manage_workforce action=gaps` (overdue count), not through the worker view.
- **LW-01 (High)** - the observation shows the duty as overdue/complete normally; nothing discloses
  that the Night round skips the care-task cash cost, so the agent cannot see the difference from a
  manual round.
- Confirmations: no hidden state is needed to recover a missed duty - rebook with
  `manage_workforce action=roster` or complete manually with `run_round`.
