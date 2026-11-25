# Stage 3 — Onboarding — seasonal-hiring farmer

## Stage verdict

Partially functional.

## Scope

Trace `onboardingRampDays` into task planning and observable crew state; verify elapsed-day behavior for low-skill hires, peak-phase extensions, recovery after the ramp and repeated hires.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `assign_task` in `laborToolEntries`; hire tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `workerId`, `task`, `kind` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, first-hire availability | Enforced | source-verified |
| Handler | `task-assignments.ts#planChore` `:785` calls `onboardingRampDays` | Real handler | source-verified |
| Engine mutation | ramp factor applied to chore planning/attendance | Mutates task plan | source-verified |
| Scheduler / Night caller | `rollTaskAttendance` `task-assignments.ts:479` | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants` | Guarded | source-verified |
| Observation | `rampDaysRemaining` `observe-alerts.ts:1404`, `observe.ts:326` | Observable | source-verified |
| Ledger / NAV / scoring | no ramp-specific cash effect | None | source-verified |

## Positive path

`onboardingRampDays` (`labour-ramp.ts:18`) is now consumed by `planChore` (`task-assignments.ts:785`) and published as `rampDaysRemaining`, so a low-skill hire is visible as ramping and task planning accounts for it. Peak phases add two days (`ONBOARDING_RAMP_PEAK_EXTRA_DAYS`).

## Negative / guard path

The function returns a constant 14 (or 16 in peak) days whenever `skill < 0.8` and has no hire-day input, so elapsed days never reduce the ramp and there is no completion path: a worker is always ramping until skill crosses 0.8. Repeated hires restart the same fixed window.

## Exact citations

- `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` (`:18`)
- `src/farmbench/engine/task-assignments.ts#planChore` (`:671`, `:785`)
- `src/farmbench/engine/observe-alerts.ts` (`:1404`)
- `src/farmbench/engine/observe.ts` (`:326`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-02 | High | Ramp is skill-gated constant with no elapsed-day interpolation or completion path. |
