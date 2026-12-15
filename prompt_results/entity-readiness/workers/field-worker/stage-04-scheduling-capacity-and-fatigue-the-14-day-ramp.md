# Stage 4 — Scheduling, capacity and fatigue: the 14-day ramp

Scope: verify `ONBOARDING_RAMP_DAYS = 14`, 1.25×/1.5× multipliers, fatigue formula and nightly −12, with the conditional-recovery caveat. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ramp constants | `ONBOARDING_RAMP_DAYS = 14` (`labour-ramp.ts:5`), `ONBOARDING_HOURS_MULTIPLIER = 1.25` (`:20`), +2 peak (`:23-30`), skipped skill ≥0.8 (`:54-64`) | source-verified | live, state-derived |
| Capacity consumption | `onboardingHoursFactorForWorker` (`:87-95`), `effectiveCrewHoursFactor` (`scheduler/capacity.ts:48-55`) | source-verified | reciprocal of 1.25 only (FW-02) |
| Vague multiplier | `VAGUE_HOURS_MULTIPLIER = 1.5` (`task-assignments.ts:190,918`) | source-verified | not in capacity |
| Fatigue/recovery | `fatigueGainForHours` (`labor.ts:136-141`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:289`), Night gate (`labor-system.ts:1020-1030`) | source-verified | −12 conditional (FW-04) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `set_worker_schedule`, duty tools |
| Registration / availability | labor/field-work registries |
| Handler | `updateWorkerDay` with ramp-derived hours |
| Engine mutation | fatigue/hire stamps persisted |
| Scheduler/Night caller | `capacityResourcesForState`; `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | `rampDaysRemaining` published via `crewPayRampProjection` |
| Ledger/NAV settlement | ramp inefficiency feeds wage accrual |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-02 (Medium), FW-04 (Medium, partially fixed). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a new hand inside ramp consumes 1.25× hours; after 14 days factor returns to 1.
- Negative: overtime/injured/night-exposed hand does not get −12 (FW-04).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-02`, `FW-04`. No runtime provider or full suite was run.
