# Stage 5 — Rosters (crew-development)

**Stage verdict:** Partially functional.

**Scope:** `manage_workforce` `roster`/`run_round`/`gaps`; `setStandingDuty`/`advanceStandingDuties` into materialized duties and seeded attendance inside `advanceDelegationNight`/`createLaborSystem`, owner-only farms, overdue alerts and retry without duplicate completion.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`dutyCode`, `task`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to roster cases. |
| Handler | `src/farmbench/tools/registry/workforce.ts` (roster/run_round/gaps cases) | source-verified | Calls `setStandingDuty`. |
| Engine mutation | `src/farmbench/engine/workforce.ts#setStandingDuty`, `#advanceStandingDuties` (293–315), `src/farmbench/engine/care.ts#CARE_TASKS` (15–27) | source-verified | Rotation from `completions.length`. |
| Scheduler / Night caller | `src/farmbench/engine/delegation.ts#advanceDelegationNight`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/task-assignments.ts#rollWorkerReliabilityNight` (437–472) | source-verified | Attendance rolls into reliability. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | source-verified | Duties/completions bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` (1400+) | source-verified | Payroll/ramp readouts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Care ledger stamped only for present worker. |

## Positive path

`advanceStandingDuties` seeds attendance via `rollTaskAttendance`, records a completion, and stamps the care ledger only when the worker is present/not late (workforce.ts:293–315); `rollWorkerReliabilityNight` folds present/late/no_show into reliability (task-assignments.ts:437–472), and owner-only farms run through `createLaborSystem`.

## Negative / guard path

A `no_show` or `late` has no direct incident count, unpaid-day payroll adjustment or morale hit on the duty path — only the reliability EWMA moves. `setStandingDuty` accepts only `CARE_TASKS` values, but the `manage_workforce` description does not enumerate them. Rotation uses the whole-seam `completions.length % duty.assignees.length` rather than a per-duty counter.

## Findings

- CD-02 (Medium): duty attendance has no direct consequence — [findings-and-fixes.md](findings-and-fixes.md).
- CD-03 (Low): roster task vocabulary undiscoverable — [findings-and-fixes.md](findings-and-fixes.md).
- CD-05 (Low): global rotation counter — [findings-and-fixes.md](findings-and-fixes.md).
