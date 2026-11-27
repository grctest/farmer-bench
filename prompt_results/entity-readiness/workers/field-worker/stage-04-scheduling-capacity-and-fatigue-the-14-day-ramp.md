# Stage 4 — Scheduling, capacity and fatigue: the 14-day ramp

**Stage verdict: Partially functional.** `ONBOARDING_RAMP_DAYS = 14` and the 1.25× hours factor are live and consumed by capacity as the reciprocal, but ramp is derived from skill≥0.8 stamps and nightly −12 recovery is conditional, so a ramping hand who works overtime may not recover.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | Ramp is engine-internal, no public setter (source-verified) |
| Reachable | PASS | Derived from persisted hire stamps (source-verified) |
| Executed | PASS | `capacityResourcesForState` applies reciprocal factor (source-verified) |
| Effective | PARTIAL | −12 recovery gated on zero order hours/no overtime (source-verified) |
| Observable | PARTIAL | Ramp days echoed at hire, not in `buildObservation` crew view (source-verified) |
| Settled | PASS | Hire stamps and fatigue persist (source-verified) |
| Repeatable | PASS | Ramp recomputed from absolute day (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `ONBOARDING_RAMP_DAYS = 14`, `ONBOARDING_HOURS_MULTIPLIER = 1.25` | `src/farmbench/engine/labour-ramp.ts:5,20` | source-verified |
| Ramp ends at skill ≥ 0.8 | `src/farmbench/engine/labour-ramp.ts:58` | source-verified |
| `capacityResourcesForState` uses `1/onboardingHoursFactorForWorker` | `src/farmbench/engine/scheduler/capacity.ts:194-207` | source-verified |
| Night recovery `−NIGHT_FATIGUE_RECOVERY_POINTS` only when no orders/overtime | `src/farmbench/engine/labor-system.ts:1017-1025` | source-verified |
| `NIGHT_FATIGUE_RECOVERY_POINTS = 12` | `src/farmbench/engine/labor.ts:141` | source-verified |

## Full trace

- **Public tool + schema.** No dedicated ramp tool; `hire_worker` echo includes `rampDaysRemaining`. _[source-verified]_
- **Handler.** `onboardingHoursFactorForWorker` returns 1.25 while ramp remains, else 1. _[source-verified]_
- **Engine mutation.** `capacityResourcesForState` divides capacity by the factor, so a ramping hand supplies 1/1.25 of a trained hand. _[source-verified]_
- **Scheduler / Night.** `labor-system.ts` night pass recovers 12 only for idle/no-overtime hands; night-work exposure adds 5 per outstanding chore. _[source-verified]_
- **Persisted state.** `hiredDay`/`hiredYearIndex` on `WorkerState`; `elapsedHireDays` spans year boundaries. _[source-verified]_
- **Observation.** Ramp is not surfaced by `buildObservation`; only hire echo. _[source-verified]_
- **Exact symbols.** `ONBOARDING_RAMP_DAYS`, `onboardingRampDaysRemaining`, `onboardingHoursFactorForWorker`, `capacityResourcesForState`, `NIGHT_FATIGUE_RECOVERY_POINTS`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

A capacity plan that ignores the 1.25× ramp is visibly short, but the 1.5× vague multiplier is a different code path and the −12 recovery is not unconditional. See FW-02 and FW-04.
