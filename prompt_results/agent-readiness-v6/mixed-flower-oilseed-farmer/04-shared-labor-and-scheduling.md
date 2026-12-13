# Stage 4 - Shared labor and scheduling

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| One crew pool serves both blocks | source-verified | `src/farmbench/engine/labor-system.ts#createLaborSystem`, `#dailyLaborCycle`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | Crew slots derived from employed hands; shared across orders |
| Scheduler dispatches by priority and qualification | source-verified | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `#operatorQualifiedForOperation` | One queue for both enterprises |
| Completion settles crop work | source-verified | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | Flower harvest has its own branch; grain its own |
| Hand-cut flower labour is charged per cut | source-verified | `src/farmbench/engine/labor.ts#postFlowerCutLabour` | Deduped by crop-year-cut (and zone scope) |
| Hand harvest labour staging | source-verified | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (cut flowers 4 crew / 12 h / 48,000c per acre) | Binds cash and hours |
| Worker skill prices harvest | source-verified | `src/farmbench/engine/workforce.ts#workerSkillFactor`; `src/farmbench/engine/worker-performance.ts#performanceScore` | Skill factor divides cut labour; performance is separate from reliability
| A flower order cannot silently bind as grain harvest | source-verified | `src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | Operation and crop-scope gates |

## Trace

- Public tool/action + schema: `create_work_order`, `activate_work_order`, `harvest_field`, `get_action_capacity`.
- Registration/availability: scheduler/field_work.
- Handler: work-order creation -> scheduler dispatch -> completion.
- Engine mutation: operator hours/fatigue, order progress, crop settlement.
- Scheduler/Night: `runScheduler` once per tick; capacity derived once.
- Persisted state/invariants: work orders, worker hours, daily shift cap.
- Observation/alert: `WORK_ORDER_REASSIGNED`, capacity readouts.
- Ledger/NAV: fuel/wear/wages.
- Repeatability: queueing across enterprises; paused orders carry over.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified); one shared capacity pool creates real contention between the flower cuts and sunflower harvest.
