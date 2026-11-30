# Stage 4 — Scheduling, capacity, fatigue and the 12-hour cap (owner)

Scope: verify `ownerCapacityMultiplier`/`slipForOperator` change scheduled capacity, fatigue accrues with nightly recovery, and the cap rejects rather than truncates. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner capacity | `capacityResourcesForState` (`scheduler/capacity.ts:382-384`) | source-verified | owner hours cap 12, overtime multiplier 1.5 |
| Slip | `slipForOperator` (`scheduler/index.ts`) | source-verified | wellbeing fatigue/sleep/stress slows owner hours |
| Fatigue/recovery | `fatigueGainForHours` (`labor.ts:136-141`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:289`) | source-verified | hired nightly −12; owner via wellbeing pass |
| Daily cap | `withinOperatorDailyShiftCap` (`labor.ts:485-496`) | source-verified | day-keyed, not silent extra hours |
| Night persistence | `createLaborSystem` (`labor-system.ts:719`) → private `runNightDomainPasses` (`:678`) | source-verified | helper private (OWN-06 Low) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `start_work_order`, `get_action_capacity`, `advance_one_day` |
| Registration / availability | scheduler/observe registries |
| Handler | `tools/registry/scheduler.ts` |
| Engine mutation | work orders bind using capacity and qualification; fatigue persisted |
| Scheduler/Night caller | `capacityResourcesForState`, Night `labor-system.ts:890-898,1020-1030` |
| Persisted state / invariants | wellbeing/owner seams; `resetOperatorDailyHoursNight` clears day seam |
| Observation / alert | `buildObservation` publishes capacity/hours/coverageHint |
| Ledger/NAV settlement | overtime band visible via catalog multiplier, not cash-minted |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-05 (Low dual hour accounting), OWN-06 (Low private helper citation). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: owner with fatigue 30 and 4 h worked can bind a 4 h order inside the band.
- Negative: a request pushing the day past `shiftHours × 1.5` is rejected/queued; fatigue ≥90 blocks binding.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-05`, `OWN-06`. No runtime provider or full suite was run.
