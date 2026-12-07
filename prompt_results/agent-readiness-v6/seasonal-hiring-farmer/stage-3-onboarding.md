# Stage 3 — Onboarding

`onboardingRampDays` into task planning and observable crew state: elapsed-day behaviour, peak extensions, recovery after the ramp and repeated hires.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `rampDaysRemaining` published by the hire response (`labor.ts:716-720`) |
| Reachable | Pass | derived from hired stamps |
| Executed | Pass | `onboardingRampDaysRemaining` (`src/farmbench/engine/labour-ramp.ts:67`) |
| Effective | Pass | ramp hours factor consumed by task planning (`src/farmbench/engine/task-assignments.ts:928`) and observation (`observe-alerts.ts:3196`) |
| Observable | Pass | remaining days in response and observation |
| Settled | Pass | elapsed = `(yearΔ)*365 + dayΔ` from persisted stamps (`labour-ramp.ts:33-51`) |
| Repeatable | Pass | repeated hires each carry their own stamp |

## Per-stage trace

- **Tool / schema:** `hire_worker`, `get_worker_performance`.
- **Registration / availability:** labor and labor-performance registries.
- **Handler:** `onboardingRampDays`/`onboardingRampDaysRemaining` (`labour-ramp.ts:54`, `:67`).
- **Engine mutation:** none; reads worker `hiredDay`/`hiredYearIndex`.
- **Scheduler / Night caller:** `planChore` / capacity consume `onboardingHoursFactorForWorker` (`labour-ramp.ts:87-95`).
- **Persisted state / invariants:** hire stamps on the worker.
- **Observation / alert:** `rampDaysRemaining` readout.
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/labour-ramp.ts#onboardingRampDays]]`, `[[src/farmbench/engine/labour-ramp.ts#onboardingRampDaysRemaining]]`, `[[src/farmbench/engine/labour-ramp.ts#elapsedHireDays]]`.
- **Evidence class:** source-verified.

## Key observations

- Ramp is 14 days, +2 in planting/harvest/calving, and zero at skill >= 0.8 (`labour-ramp.ts:54-64`).
- Remaining days decrease with elapsed hire days and floor at zero, so there is a real completion path (this closes the prior H-03 readout concern).
- The hours multiplier is 1.25 while ramping and the capacity factor is its reciprocal (`labour-ramp.ts:20`, `:87-95`).

**Stage verdict: Fully functional.**
