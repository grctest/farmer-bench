# Stage 3: onboarding (seasonal-hiring, v6 re-run)

**Verdict:** Functional (source-only); H-03 resolved. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Consumer | Evidence |
|---|---|---|---|---|
| Effective | `onboardingRampDays` | `engine/labour-ramp.ts` | ramp input to planning | source-verified |
| Observable | `onboardingRampDaysRemaining` | `labour-ramp.ts:67` with elapsed-day logic at `:92` | published as `rampDaysRemaining` at `tools/registry/labor.ts:703` | source-verified |
| Executed | `planChore`, `rollTaskAttendance`, `workerAvailable` | `engine/task-assignments.ts:911` (imports the ramp helper), `engine/labor.ts` | attendance/fatigue/hours | source-verified |
| Effective | `capacityResourcesForState` | `engine/scheduler/capacity.ts` | hired hands create scheduler slots | source-verified |

## Trace

A low-skill hire's onboarding ramp now shrinks with elapsed days and is published as `rampDaysRemaining` in the hire result (`labor.ts:703`), observed in `observe-alerts.ts:2206`, and consumed by task planning (`task-assignments.ts:911`). Once elapsed days exceed the ramp, the worker is no longer penalised (`labour-ramp.ts:92`). This closes the prior H-03 agent-friction gap: a constant remaining-days read with no completion path is no longer the current behaviour. A `rampComplete` boolean would sharpen the terminal signal but is not required.

No open finding at this stage. See [H-03 (resolved)](../findings-and-fixes.md#h-03--onboarding-ramp-remaining-days-readout-resolved).
