# Stage 3 — Onboarding

**Verdict: fully functional.** The ramp is state-derived, time-elapsing, peak-extended, published and consumed by task planning.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | hire result publishes `onboardingDays` and `rampDaysRemaining` (`registry/labor.ts:742-743`) | source-verified |
| Reachable | pass | any hire | source-verified |
| Executed | pass | `onboardingRampDaysRemaining` = total − elapsed hire days, floored at 0 (`labour-ramp.ts:68-78`) | source-verified |
| Effective | pass | low-skill (<0.8) hires ramp 14 days plus a peak-phase extension; `onboardingHoursFactorForWorker` slows chore pricing and crew hours; recovery is automatic when elapsed days pass the total | source-verified |
| Observable | pass | `observe-alerts.ts:4351` publishes `rampDaysRemaining`; `task-assignments.ts:1042` consumes it | source-verified |
| Settled/durable | pass | elapsed days derive from persisted `hiredYearIndex`/`hiredDay`, so it survives ticks and repeated hires | source-verified |

## Trace

- Engine: `onboardingRampDays` (`labour-ramp.ts:55`), `onboardingRampDaysRemaining` (68), `onboardingHoursFactorForWorker` (87).
- Consumers: `task-assignments.ts#planChore` (1042), crew capacity reciprocal, observation alerts.
- Persisted state: hire stamps on the worker.
- Symbols: `ONBOARDING_RAMP_DAYS`, `ONBOARDING_RAMP_PEAK_EXTRA_DAYS`, `ONBOARDING_HOURS_MULTIPLIER`.

## Notes

H-03 is resolved: the readout is not a constant; it counts down with elapsed days and is consumed by planning. Repeated hires each carry their own stamps.
