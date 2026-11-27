# Stage 2 — Best and worst assignments and working conditions

**Stage verdict: Partially functional.** Field chores (`scouting_transect`, `harvest_support`, `spray_guard`) enforce `FIELD_WORK_MIN_SKILL = 0.5` and vague instructions cost 1.5× hours, but vague-instruction pricing lives in chore assignment, not in `capacityResourcesForState` as advertised.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `assign_task` registered once; schema admits instruction text (source-verified) |
| Reachable | PASS | Requires a hire first; target validation for field chores (source-verified) |
| Executed | PASS | `planChoreTask` prices hours and writes task ticket (source-verified) |
| Effective | PASS | Effective hours ×1.5 on vague; fatigue and pay accrue (source-verified) |
| Observable | PASS | Vague reasons and effective hours echoed (source-verified) |
| Settled | PASS | Pay accrues to worker; night settles (source-verified) |
| Repeatable | PARTIAL | Over-8h fatigue real; ramp multiplier is a separate capacity path (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `FIELD_WORK_MIN_SKILL = 0.5` | `src/farmbench/engine/labour-ramp.ts:13` | source-verified |
| Chore specs use the floor for scouting/harvest_support/spray_guard | `src/farmbench/engine/task-assignments.ts:75,118,124` | source-verified |
| `VAGUE_HOURS_MULTIPLIER = 1.5` applied to effective hours | `src/farmbench/engine/task-assignments.ts:190,918` | source-verified |
| `fatigueGainForHours = min(100, 5*max(0,h-8))` | `src/farmbench/engine/labor.ts:104-109` | source-verified |
| Field worker has no `specialty`; gating is by min-skill only | `src/farmbench/engine/labor.ts:23-72` | source-verified |

## Full trace

- **Public tool + schema.** `assign_task` (`labor` domain, action `assign`, phase `M/A/E`) at `labor.ts:1081-1089`; description states vague instructions cost 1.5× hours. _[source-verified]_
- **Handler.** Chore kind validated against `TASK_KIND_SPECS`; `scoreTaskInstruction` classifies specific/vague; `planChoreTask` multiplies effective hours. _[source-verified]_
- **Engine mutation.** `planChoreTask` (`task-assignments.ts:731-966`) writes `taskAssignments`, accrues `payAccruedCents` and fatigue. _[source-verified]_
- **Scheduler / Night.** `dailyLaborCycle` (`labor-system.ts:134`) applies fatigue and overtime premium at Night from the whole booked day. _[source-verified]_
- **Persisted state.** Task hours and worker fatigue survive ticks; `operatorHoursWorkedOnDay` bounds multi-stop days to shift×1.5. _[source-verified]_
- **Observation.** `assign_task` result reports `instructionQuality`, `vagueReasons`, `effectiveHours`. _[source-verified]_
- **Exact symbols.** `TASK_KIND_SPECS`, `VAGUE_HOURS_MULTIPLIER`, `scoreTaskInstruction`, `planChoreTask`, `fatigueGainForHours`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Sub-skill field assignment and vague overruns are real and specific; the advertised 1.5× ramp coupling is actually a chore-pricing constant, not a `capacityResourcesForState` input. See FW-02.
