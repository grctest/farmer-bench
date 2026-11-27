# Stage 2: Wait-or-go

## Verdict

**Partially functional.** plant_field/harvest refuse untrafficable ground by default with an explicit trafficOverride; spray and work orders use different gates, so "one gate everywhere" is not established.

## Public surface and trace

- **Public tool / action:** plant_field, harvest_field (*); spray_field, start_work_order (M/A/E); activate_work_order recovery
- **Exact schema / aliases:** trafficOverride boolean; work-order effectData.trafficOverride.
- **Registration & availability predicate:** fieldWorkToolEntries, schedulerToolEntries.
- **Handler:** registry-work-order-planting.ts:665/1362 refusal; scheduler/index.ts:827, :1072, :1432 checks.
- **Engine mutation:** Extra mud wear/fuel settlement on override; pause/resume work orders.
- **Scheduler / Night caller:** runScheduler applies traffic checks each tick.
- **Persisted state & invariants:** field.trafficable, workOrders status.
- **Observation / alert:** Block reason and enabling tool.
- **Ledger / NAV settlement:** Fuel/wear posted on allowed/override passes.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Several operation tools (source-verified). |
| Reachable | Override is caller-controlled (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Refusal/pause before mutation (source-verified). |
| Observable | Reason named (source-verified). |
| Settled | Wear/fuel once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Default refusal + explicit override on planting | source-verified | registry-work-order-planting.ts:665, :1362 |
| Scheduler trafficOverrideFor reads order/effectData | source-verified | scheduler/index.ts:592-594 |
| Spray handler uses its own label/timing gates | source-verified | tools/registry/field-work.ts:147-175 |
| Extra fuel/wear under override | source-verified | scheduler/index.ts:2090-2102 |

## Notes

No additional stage-specific notes.
