# Stage 2 — Best/worst assignment and working conditions (owner)

Scope: verify the 12 h / 1.5× `owner_operator` band, daily cap, fatigue accrual, and meaningful solo owner work. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner band 12 h / 1.5× | `OWNER_OPERATOR_BANDS` (`labor.ts:437-440`) from `labour.json` | source-verified | catalog-derived, not caller-supplied (OWN-04 Low) |
| Daily cap | `withinOperatorDailyShiftCap` (`labor.ts:485-496`) | source-verified | `workedToday + requested ≤ shiftHours × 1.5` |
| Fatigue accrual | `fatigueGainForHours` (`labor.ts:136-141`), `updateWorkerDay` (`:144-164`) | source-verified | `5 × max(0, hours − 8)`, clamped 100 |
| Skill/exemption | `operatorQualifiedForOperation` (`scheduler/index.ts:280-393`) | source-verified | owner skips hired certs but not fatigue/injury |
| Solo viability | `crewStrategyHint` (`labour-management.ts`) | source-verified | owner-only farm is a valid opening |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `start_work_order`, `assign_task` |
| Registration / availability | scheduler/field-work registries, single entries |
| Handler | `tools/registry/scheduler.ts`, `tools/registry/field-work.ts` |
| Engine mutation | `updateWorkerDay` persists fatigue/pay; work orders mutate field state |
| Scheduler/Night caller | `capacityResourcesForState` (`scheduler/capacity.ts:382-384`), Night pass `labor-system.ts:894-898` |
| Persisted state / invariants | owner hours via wellbeing seam; nightly reset `resetOperatorDailyHoursNight` |
| Observation / alert | `buildObservation` publishes hours/fatigue/laborFactor/coverageHint |
| Ledger/NAV settlement | owner hour cost zero; 1.5× applies only to hired overtime band uses |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-04 (Low, provisional band), OWN-05 (Low, dual accounting). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a 10 h owner day on a 12 h band pays regular hours with no premium.
- Negative: a 13 h request is rejected by the daily cap; fatigue ≥90 removes availability.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-04`, `OWN-05`. No runtime provider or full suite was run.
