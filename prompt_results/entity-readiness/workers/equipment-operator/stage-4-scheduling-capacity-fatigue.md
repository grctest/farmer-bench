# Stage 4: Scheduling, capacity, fatigue and overtime

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional (OPE-03 FIXED, OPE-05 Low).** Evidence: source-verified + committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Operator hours in capacity | `capacityResourcesForState` (`scheduler/capacity.ts:193-230`) | source-verified | crew = 1 + employed hands |
| Fatigue accrual/recovery | `updateWorkerDay` (`labor.ts:112-132`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:141`) | source-verified | 5×(hours−8) capped 100; nightly recovery |
| `OPERATOR_EXHAUSTED` | `delegation.ts:620`, `workforce.ts:255,419`, `tools/registry/field-work.ts:813`, `tools/registry/labor.ts:1139-1150` | source-verified | fatigue ≥90 removes availability with specific code |
| Daily cap | `withinOperatorDailyShiftCap` (`labor.ts:337-348`), `recordOperatorHoursWorked` (`:355-386`) | source-verified | shiftHours×1.5 enforced across the day |
| Overtime 1.5x | Night `labor-system.ts:894`, machinery-configure `tools/registry/machinery-configure.ts:632`, `assign_task` `tools/registry/field-work.ts:826` | source-verified + committed-artifact | OPE-03 FIXED in `b22a8a34` |
| Night pass | `createLaborSystem` (`labor-system.ts:719`), private `runNightDomainPasses` (`:678`) | source-verified | OPE-05 citation drift |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Work-order/field-work/advance-one-day tools registered once; no caller-settable overtime flag. |
| Reachable | Operator qualified and within daily cap; over-cap work queues. |
| Executed | Handlers call `updateWorkerDay` with catalog overtime multiplier; Night resets daily seam (`resetOperatorDailyHoursNight`, `labor.ts:389-403`). |
| Effective | Overtime premium accrues once on all three mutation paths after the Nov-28 fix; fatigue ≥90 blocks binding. |
| Observable/recoverable | `get_worker_exposure` publishes fatigue/hours; `rest_worker`/`rest_until_fit` recover; `OPERATOR_EXHAUSTED` names next tool. |
| Settled/durable | Seams persist through Night; runtime survival not probed. |
| Repeatable/economical | Deterministic fatigue/overtime; no run executed. |

## Stage-specific trace

The stale OPE-03 defect is resolved: `assign_task` now computes `overtimeAllowed: workerHours > worker.shiftHours` and uses `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`tools/registry/field-work.ts:826`, commit `b22a8a34`), matching the Night path (`labor-system.ts:894`) and machinery-configure (`tools/registry/machinery-configure.ts:632`). `runNightDomainPasses` remains module-private (OPE-05), with `createLaborSystem` as the public entry point.

## Stage findings and fixes

OPE-03 resolved (committed-artifact), OPE-05 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a 10 h operator day on an 8 h shift pays 2 h at 1.5x once via `assign_task`.
- Negative: hours within shift pay plain rate; fatigue ≥90 returns `OPERATOR_EXHAUSTED` with unchanged hours.
- Probe status: **not run**.
