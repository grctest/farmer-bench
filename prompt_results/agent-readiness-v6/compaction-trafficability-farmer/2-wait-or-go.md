# 59 Stage 2 — Wait-or-go

Gate verdict: **Partial** (source-verified). CT-01 + CT-02 still open.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `plant_field` `*` | `fieldWorkToolEntries` order 11 | no booking window-block; `createPlantingWorkOrder` | work order | scheduler pause gate | order | refusal text mentions `trafficOverride:true` | fuel/wear at completion | `tools/registry/field-work.ts:269-343`; `engine/scheduler/index.ts:910` | source-verified | Partial |
| `harvest_field` `*` | order 17 | `closedWindowBlock(...,trafficOverride)` before booking | work order | scheduler + completion | order | `WORK_WINDOW_CLOSED` data + enabling tool | mud wear/fuel priced | `field-work.ts:166-198,624-637` | source-verified | Pass |
| `spray_field` `M/A/E` | order 15 | `closedWindowBlock(state,fieldId,'spray')` — **no override arg** | work order | scheduler | order | same closed-window data | as above | `field-work.ts:360-366` | source-verified | Partial |
| `start_work_order` `M/A/E` op aliased; `activate_work_order` | `schedulerToolEntries` orders 10/12 | `createOperationWorkOrder`; resume via `autoResumeDecision` | order | `runScheduler` | paused/resume states | paused reasons name enabling tools | completion postings | `tools/registry/scheduler.ts:337,369` | source-verified | Pass |

Evidence: default pause/refusal on `!field.trafficable` at scheduler dispatch (multiple operation sites, `scheduler/index.ts:910,1178,1561,1641`); `trafficOverrideFor(order)` = order/effectData boolean only (`:612-616`) — **no skill/cert/variance prerequisite anywhere in that gate or in work-window dispatch** (CT-02). Override pricing is real but separate: `engine/machinery.ts#weatherWearMultiplier` (×1.5 forced, mud base 2.5) and `#terrainFuelUplift` (+0.10 forced). Override does **not** waive lightning/smoke closure (only trafficability flips in `assessWorkWindow`). Spray booking cannot override at all (asymmetric with plant/harvest). Night mutations blocked by dispatcher guard (`runner/dispatcher.ts:1207`).
