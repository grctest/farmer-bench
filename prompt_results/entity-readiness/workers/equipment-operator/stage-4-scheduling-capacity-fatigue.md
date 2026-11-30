# Stage 4 — Scheduling, capacity, fatigue and overtime

Scope: verify operator hours in capacity, fatigue accrual/recovery, `OPERATOR_EXHAUSTED`, day cap, and 1.5× overtime on all mutation paths. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Operator hours in capacity | `capacityResourcesForState` (`scheduler/capacity.ts`) | source-verified | crew = owner + employed hands |
| Fatigue/recovery | `fatigueGainForHours` (`labor.ts:136-141`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:289`) | source-verified | `5×max(0,hours−8)`, nightly −12 |
| `OPERATOR_EXHAUSTED` | `delegation.ts`, `workforce.ts`, `tools/registry/field-work.ts`, `tools/registry/labor.ts` | source-verified | fatigue ≥90 removes availability |
| Daily cap | `withinOperatorDailyShiftCap` (`labor.ts:485-496`), `recordOperatorHoursWorked` (`:503-534`) | source-verified | shiftHours×1.5 across the day |
| Overtime 1.5× | Night `labor-system.ts:894-898`, machinery-configure, `assign_task` `tools/registry/field-work.ts:826` | source-verified | OPE-03 fixed on all three paths |
| Night pass | `createLaborSystem` (`labor-system.ts:719`), private `runNightDomainPasses` (`:678`) | source-verified | OPE-05 citation drift |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | work-order/field-work/advance-one-day tools |
| Registration / availability | no caller-settable overtime flag |
| Handler | `updateWorkerDay` with catalog multiplier on each path |
| Engine mutation | overtime premium accrues once; fatigue persisted |
| Scheduler/Night caller | `resetOperatorDailyHoursNight` (`labor.ts:536-551`) |
| Persisted state / invariants | day-keyed hour seam; fatigue 0..100 |
| Observation / alert | fatigue/hours published; `OPERATOR_EXHAUSTED` names next tool |
| Ledger/NAV settlement | overtime settled through `settleWorkerPay` at Night |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-05 (Low); OPE-03 resolved. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: 10 h operator day on 8 h shift pays 2 h at 1.5× once via `assign_task`.
- Negative: within-shift hours pay plain rate; fatigue ≥90 returns `OPERATOR_EXHAUSTED` with unchanged hours.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-05`. No runtime provider or full suite was run.
