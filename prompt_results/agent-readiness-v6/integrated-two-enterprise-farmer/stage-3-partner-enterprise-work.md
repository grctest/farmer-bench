# Stage 3 - Partner enterprise work

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `get_action_capacity` is registered and reports the day's action budget | `src/farmbench/engine/labor-system.ts`; `tools/registry/labor.ts` | source-verified |
| Effective | Pass | field work and herd chores draw on one crew-hour/daily-capacity authority; work orders compete in one scheduler queue | `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/herd-work.ts#herdWorkPhaseHours` | source-verified |
| Effective | Pass | livestock chores are capped per phase with an overtime charge, so a herd cannot consume unlimited crew hours | `engine/herd-work.ts#HERD_CHORE_PHASE_CAP`, `#herdChoreOvertimeCostCents` | source-verified |
| Effective | Pass | cattle feed/water/care, breeding, treatment and movement are dispatched through `manage_livestock` with the shared action table | `tools/livestock/registry-livestock.ts:253-426` | source-verified |
| Effective | Pass | planting, spraying and harvest are scheduler work orders binding machine and operator | `tools/registry/field-work.ts#fieldWorkToolEntries`; `engine/scheduler/index.ts#runScheduler` | source-verified |
| Starvation | Pass | a herd with no reserve gets no gain (growth ratio still applies but consumed feed is zero), and sufficiency scales production; the two enterprises share feed rather than one silently eating the other | `engine/livestock-tick.ts:536-568`; `engine/livestock-tick-helpers.ts#herdSufficiency` | source-verified |
| Observable | Pass | capacity, order status and herd care ages are readable | `get_action_capacity`, `get_work_order_status`, `get_herd_status` | source-verified |
| Recoverable | Pass | paused orders resume or cancel with the carry-over chain; chores refuse with an overtime price or a named enabling tool | `engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |

## Notes

- The shared-capacity question is answered in the positive direction: both enterprises draw on the same labour and scheduler state, so the agent must sequence them, and the engine prices overtime instead of allowing free double-booking.
- Nothing was executed.
