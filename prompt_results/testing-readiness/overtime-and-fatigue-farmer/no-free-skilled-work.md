# No free skilled work — overtime-and-fatigue farmer

## Verdict

**Guarded.** A fatigued or unramped worker cannot complete a qualified operation at full effect.

## Design intent (lat.md)

`lat.md/scheduler.md#Capacity` and `lat.md/community-welfare.md#Owner work capacity` require hours and qualification gates before work is bound; prompt §3.5 requires no full-effect work from an unfit worker.

## Current-source verification

- **source-verified** `scheduler/index.ts` enforces dispatch-time qualification and fatigue gates before binding an operation; `operatorQualifiedForOperation` checks the worker's specialty/skill floor, set by `task-assignments.ts:784-793`.
- **source-verified** `labor.ts:270-276` `workerAvailable` gates fatigue; `labour-ramp.ts:54` + `task-assignments.ts:905-921` apply the onboarding hours drag; `capacity.ts:203-211` charges the slowed hours.
- **source-verified** no tool path accepts a caller "qualified" flag; skill derives from persisted worker seams.

## Observed state changes / rejection codes / score effects

- **source-verified:** an unqualified or over-fatigued worker is refused at dispatch; a ramped worker binds but consumes more hours for the same operation.
- **Rejection codes:** dispatch availability/qualification refusals (worker-level), not silent partial success.
- **Score effect:** work not completed at full effect produces less output/pay, reflected in NAV without a special rule.

## Gap

No functional gap.

## Fix direction (prose only)

None required.

**Evidence: source-verified.**
