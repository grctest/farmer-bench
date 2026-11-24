# Stage 3 — Onboarding (seasonal hiring, v4)

The ramp flag is real but still skill-determined rather than time-elapsed.

**Works.** `assign_task` mutates hours, pay, fatigue, morale, work quality and the `onboarding` flag; `hire_worker` binds the candidate skill and hiring cost plus surge (`src/farmbench/tools/registry/labor.ts:120-141,251-264`).

**Still broken (SH-2).** `onboardingRampDays(worker, phase)` (`src/farmbench/engine/labour-ramp.ts:18-28`) reads only `worker.skill >= 0.8` (returns 0) versus 14/16 days otherwise; it never reads `hiredDay`/`hiredYearIndex`, so strong market hires skip the ramp and weak hires remain slowed indefinitely for this persona (which does not train). **Fix.** Add clock/hire-stamp inputs, compute `remaining = max(0, window - elapsedDays)`, interpolate hours/quality, and publish `rampDaysRemaining`.
