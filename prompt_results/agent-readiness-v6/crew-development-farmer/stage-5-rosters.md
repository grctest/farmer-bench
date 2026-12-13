# Stage 5 - Rosters

Goal: `manage_workforce` `roster`/`run_round`/`gaps`; trace `setStandingDuty` and `advanceStandingDuties` into materialized duties and seeded attendance inside `advanceDelegationNight`/`createLaborSystem`, including owner-only farms, overdue alerts and retry without duplicate completion.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Book duty | `roster` (`src/farmbench/tools/registry/workforce.ts:92-128`) -> `setStandingDuty` (`src/farmbench/engine/workforce.ts:312-382`) | source-verified |
| Bounds | 16 duties (`MAX_STANDING_DUTIES`), interval 1..30 days, care-task-only, known workers, per-assignee skill/specialty/availability (`workforce.ts:320-343`, `:92-94`) | source-verified |
| Duty identity | `DUTY-<task>-<herd|farm>` upsert (`:354-373`), so a rebook replaces instead of duplicating | source-verified |
| Night attendance | `advanceStandingDuties` (`:662-821`) called from `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:433`) and guarded against a second call in `src/farmbench/engine/labor-system.ts:541-543` | source-verified |
| Interval guard (Night) | `now - last >= intervalDays` (`workforce.ts:678-679`) | source-verified |
| Seeded attendance | `rollTaskAttendance` with `noShowProbFor` (`:721-728`); no-show/late dock morale and pay. | source-verified |
| Care ledger | `recordCareTask` for present/late (`:729-731`); unavailable hands get a `DUTY_UNAVAILABLE` notice and a no-show completion (`:689-719`) | source-verified |
| No materials cost | the Night path never calls `pay`, while the manual round charges `CARE_TASK_SPECS[task].costCents` (`:521-527`) - F-CW-07 | source-verified |
| Completion ids | `nextDutyCompletionId` via `uniqueNoticeId` (`:276-286`), bounded to 64 (`:542`, `:811`) | source-verified |
| Manual round | `run_round` (`workforce.ts:161-182`) -> `runDutyRound` (`:496-554`) | source-verified |
| Manual interval guard | none - `runDutyRound` never reads `lastDoneDay`/`intervalDays` (F-CW-02) | source-verified |
| Payroll hours | `dutyHoursForWorkerOnDay` (`:915-942`) folded into the Night labour pass so duty hours are paid once. | source-verified |
| Owner-only farm | `runNightDomainPasses` runs on the owner-only branch (`labor-system.ts:643`) and calls `advanceDelegationNight` (`:651`) | source-verified |
| Overdue alerts | `standingDutyAlerts` (`workforce.ts:824-847`) published by `gaps` and observation. | source-verified |

## Trace

`roster` -> `setStandingDuty` -> `extendedSystems.standingDuties` -> Night `advanceDelegationNight` -> `advanceStandingDuties` -> interval check -> rotation by that duty's completion history -> `rollTaskAttendance` -> `recordCareTask` (+ morale/pay adjustments) -> completion row -> payroll hours. Manual `run_round` bypasses the interval check and charges the task cost, so a repeated call pays repeatedly.

## Verdict

Partially functional (source-verified). The Night roster is sound and idempotent by interval; the manual round is the hole.
