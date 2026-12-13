# Stage 3 - Scheduling cuts

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Worker schedule action | source-verified | `src/farmbench/engine/workforce.ts` (`set_worker_schedule` through `manage_workforce`); `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | Registered |
| Standing duty action | source-verified | `src/farmbench/engine/workforce.ts#setStandingDuty` | Accepts only `CareTask` values (`src/farmbench/engine/care.ts#CARE_TASKS`) - no cutting or delivery duty (F98-01) |
| Delegate work order | source-verified | `src/farmbench/engine/delegation.ts#delegateWorkOrder` | Bounded by spend authority (`MAX_SPEND_AUTHORITY_CENTS`) |
| Runnable binding | source-verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | Binds qualified resources or queues |
| Skill prices harvest | source-verified | `src/farmbench/engine/workforce.ts#workerSkillFactor` | Divides per-cut labour |
| Reserve hours | source-verified | `src/farmbench/engine/workforce.ts#reserveHoursForState` | Overhead reserve from roster/duties/chores |
| Crew size for flower cuts | source-verified | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (`cut_flowers` crewSize 4) vs `src/farmbench/engine/labor.ts#postFlowerCutLabour` (single `workerId`) | Declared crew of 4 is settled to one operator (F98-02) |
| One shared daily shift cap | source-verified | `src/farmbench/engine/labor.ts#withinOperatorDailyShiftCap`, `#workerWithinDailyShiftCap` | 1.5x shift hours across chores and work orders |

## Trace

- Public tool/action + schema: `manage_workforce` (roster/run/gaps/spend/specialty/certify), `delegate_work_order`, `create_work_order`.
- Registration/availability: workforce/field_work; hired workers only.
- Handler: workforce registry -> engine helpers.
- Engine mutation: duties, assignments, worker hours.
- Scheduler/Night: `runScheduler`; `advanceStandingDuties` in the labour night pass.
- Persisted state/invariants: `assertStandingDutiesState`.
- Observation/alert: gaps and overdue duties.
- Ledger/NAV: wages accrue.
- Repeatability: rotations repeat by interval.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: partly - no cutting/delivery duty; crew not staffed. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: partially functional (F98-01, F98-02).
