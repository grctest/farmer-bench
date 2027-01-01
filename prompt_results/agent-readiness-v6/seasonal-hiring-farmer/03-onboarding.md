# Stage 3 — Onboarding (`onboardingRampDays`)

**Goal:** trace `onboardingRampDays` into task planning and observable crew state; verify elapsed-day behaviour for low-skill hires, peak-phase extensions, recovery after the ramp and repeated hires; a constant remaining-days read with no completion path is not a ramp.

**Stage status: Partially functional (source-verified).** The ramp is a real elapsed-day mechanism with a completion path and it reaches both `planChore` and the scheduler capacity factor (`capacityResourcesForState`). The hire response is correct. The observation readout is wrong in peak windows: `crewPayRampProjection` passes the time-of-day phase (`state.clock.phase`) into `onboardingRampDaysRemaining`, so the 2-day peak extension is dropped (F-03, Medium).

## Public surface

| Item | Value |
|---|---|
| Tool exposing the ramp | `hire_worker` returns `onboardingDays` and `rampDaysRemaining`; `get_observation.readiness.crew[].rampDaysRemaining` and `get_worker_performance` |
| Engine authority | `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`, `#onboardingRampDaysRemaining`, `#onboardingHoursFactorForWorker`, `#elapsedHireDays` |
| Consumers | `task-assignments.ts#planChore`, `scheduler/capacity.ts#capacityResourcesForState`, `observe-alerts.ts#crewPayRampProjection`, `tools/registry.labor.ts` hire response |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | constants and helpers exported; hire response publishes `onboardingDays` + `rampDaysRemaining` | `labour-ramp.ts:6,24,27,55,68,87`; `labor.ts:737-746` | source-verified |
| Ramp definition | skill `>= 0.8` → 0 days; else 14 + 2 when the day-derived phase is `planting`/`harvest`/`calving` | `onboardingRampDays` (`labour-ramp.ts:55`) | source-verified |
| Elapsed day source | `elapsedHireDays` uses persisted `hiredYearIndex`/`hiredDay` and `(year*365 + day)` deltas, clamped ≥ 0 | `elapsedHireDays` (`labour-ramp.ts:34`) | source-verified |
| Completion path | `onboardingRampDaysRemaining = max(0, total - elapsed)` — a low-skill hire reaches 0 after 14 (or 16) elapsed days | `onboardingRampDaysRemaining` (`labour-ramp.ts:68`) | source-verified |
| Repeated hires | each hire stamps its own `hiredDay`; independent ramps; no shared counter | `labor.ts:621-623`; `elapsedHireDays` | source-verified |
| Task planning | `planChore` multiplies `effectiveHours` by `onboardingHoursFactorForWorker` (1.25 while remaining > 0), returns `onboarding` + `rampDaysRemaining` on the plan | `task-assignments.ts:1087-1101,1171` | source-verified |
| Scheduler capacity | `capacityResourcesForState` sums `1/onboardingHoursFactorForWorker` per employed hand into `effectiveCrewHoursFactor`, which multiplies crew hours | `capacity.ts:356-405, 492-515` | source-verified |
| Hire-time readout | `onboardingDays` and `rampDaysRemaining` use the day-derived phase (`onboardingPhaseForDay`) | `labor.ts:737-746` | source-verified |
| Observation readout | `crewPayRampProjection` publishes `rampDaysRemaining` but passes `state.clock.phase` (`morning`/`afternoon`/`evening`/`night`) as the phase argument | `observe-alerts.ts:5445-5479` | source-verified (F-03) |
| Recovery after ramp | once remaining = 0, `onboardingHoursFactorForWorker` returns 1 → chore hours and crew capacity return to full | `labour-ramp.ts:87` | source-verified |
| Persisted state / invariants | `hiredDay`/`hiredYearIndex` on `WorkerState`; `assertLabourWorkers` covers skill/fatigue bounds | `state/invariants-foundation.ts:405-451` | source-verified |
| Ledger / NAV settlement | the ramp changes crew hours and chore pay only through the normal pay path (no ramp-specific ledger line); hire cost is posted once at hire (stage 2) | `labor.ts:178`; `scoring.ts` | source-verified |

## Reproduced arithmetic (source only)

A skill-0.5 hire on day 60 (planting window):

- `hire_worker` → `onboardingDays = 16`, `rampDaysRemaining = 16`.
- `onboardingRampDaysRemaining(worker, 'morning', clock)` (what the observation calls) → `14`.
- `planChore` and `capacityResourcesForState` call with `onboardingPhaseForDay(60) = 'planting'` → 16 and the 1.25 multiplier.
- On day 74 the observation reports `rampDaysRemaining = 0` while the chore planner and capacity still charge the 1.25 factor for two more days.

Confirmed with a pure-function introspection (`bun -e`) on the exported helper: `16` vs `14`.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Low-skill hire gets a 14-day ramp | pass | source-verified |
| Peak-phase extension (+2) applied in planning and capacity | pass | source-verified |
| Ramp completes by elapsed days (not a constant) | pass | source-verified |
| Recovery after ramp restores full hours/capacity | pass | source-verified |
| Repeated hires get independent ramps | pass | source-verified |
| Hire response publishes ramp days | pass | source-verified |
| Observation publishes the same ramp days in a peak window | **fail (F-03)** | source-verified |
| Runtime probe | not run | — |

## Post-remediation status (2026-12-31)

F-03 is implemented and verified (the current source already passes `onboardingPhaseForDay(state.clock.day)` into `onboardingRampDaysRemaining` in `crewPayRampProjection`). The hire response and the observation now report the same peak-window ramp days. The pre-remediation fail row above is historical; current check: pass. Regression: `tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts` F-03.
