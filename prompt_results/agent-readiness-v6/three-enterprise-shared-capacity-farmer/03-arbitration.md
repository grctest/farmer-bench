# Stage 3 - Arbitration

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

## What the agent must be able to do

When a dairy, greenhouse and apiary work order are all queued against the one capacity pool, the
scheduler must rank them deterministically, queue the losers with an actionable resume path, and
not let one enterprise starve another. This stage is **wired end to end** in current source and
is one of the items marked resolved in the prompt's implementation notes.

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rank orders | no public tool (ordering is internal) | derived from `state.workOrders`, which agents create via the registered work-order tools | `compareWorkOrderUrgency`: priority desc, `absoluteDueDay` asc (undated = +Infinity), `createdTick` asc, lexicographic `id`; `sortWorkOrders` then round-robins across `enterpriseId` within each priority bucket | none (ordering) | `runScheduler` sorts active list (index.ts:738-740); resume loops 1734/1769/1871 | `WorkOrderState.enterpriseId` (444) defaults to `fieldId` at `createWorkOrder` (623-624) | `get_work_orders` (observe.ts:450, phase `*`, `{cursor≥0, limit 1..200}`) publishes order state; `observe-views.ts:4858-4860` echoes `enterpriseId` | none | `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency`:1541-1557 / `#sortWorkOrders`:1559-1603 | source-verified |
| Queue loser | `create_*_work_order` tools bind or queue; `reorder_work_order` (`priority` integer required) | `reorder_work_order` domain `scheduler`, phase `M/A/E` (scheduler.ts:551-565) | when `availableSlots === 0`, operator/machine claimed, or no truck slot: `queueWorkOrder(order, 'phase_capacity')` | releases bindings for active/reserved orders | `runScheduler` arbitration loop (index.ts:829-836, 1209-1510) | order status `queued` with reason; `STARVATION_WAIT_TICKS = 40` (work-orders.ts:1722) | `get_action_capacity` queue depth; `get_work_orders` status | none until binding | `src/farmbench/engine/scheduler/index.ts#runScheduler`:655-1580; `src/farmbench/engine/scheduler/work-orders.ts#queueWorkOrder`:786-804 / `#selectNextQueuedOrder`:1731-1753 | source-verified |
| Anti-starvation | no public tool | internal | `selectNextQueuedOrder`: strict priority wins until a queued order waited 40 ticks, then longest-waiting anywhere dispatches first | none | called each dispatch tick (index.ts:1241) | order age/tick stamps | queued orders become visible as overdue/waited | none | `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder`:1731-1753 | source-verified |
| Preemption | `reorder_work_order` raises priority | domain `scheduler`, phase `M/A/E` | `preemptQueuedOrder` (index.ts:1624-1692) / `preemptForHigherPriority` (work-orders.ts:1646-1688) demote lower-priority or squad-starved holders back to `queued`, releasing bindings | status `queued` + released resources | `runScheduler` | `queuePreemptedHolder` persists demotion (index.ts:1604-1618) | `WORK_ORDER_REASSIGNED` notice for delegated orders | none | `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder`:1624-1692 | source-verified |
| Resume path | `get_work_order_resume` (read-only, phase `*`), `set_resume_conditions` (`M/A/E`), `resume_work_order` (`M/A/E`), `get_night_resume_plan` (phase `N`, read-only) | four entries in `schedulerToolEntries` (scheduler.ts:1176, 1250, 1312, 1481); shared `WORK_ORDER_ID_PROPERTIES = id | workOrderId | work_order_id | orderId` (121-126) | `resumeWorkOrder` (work-orders.ts:837-862) rebinds operator; weather pause recovery via `resumeWeatherPausedOrders` (index.ts:1695-1972), decision plan via `applyResumeDecisionPlan` (2212-2269) | order returns to active with fresh gate validation | Night block calls auto-resume plan (index.ts:2466, 2490) | `ResumeConditions` closed set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`); `MACHINE_HOLD_DAYS=5`, `AUTO_CANCEL_PAUSED_DAYS=21` | `get_work_order_resume`, `get_night_resume_plan`, `needs_activation` notices | none | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`/`#autoResumeDecision`; `src/farmbench/engine/scheduler/index.ts#resumeWeatherPausedOrders`:1695-1972 | source-verified |
| Night system wiring | no public tool | `createSchedulerSystem` registered in `systems.ts:161` | wraps `runScheduler`, posts fuel/wear costs, gates crop completion, enforces qualification/truck/fatigue | advances orders, posts `postWorkOrderCosts` | Night block (index.ts:2341-2523): stale-pause cancel 2360, overdue +1 priority bump 2418-2425, auto-resume 2466/2490, then dispatch 2528-2536 | `assertSameSystemSet` on each tick (`tick.ts:83-120`) | notices/alerts from scheduler | fuel/wear ledger posted once per binding | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`:2282-2711 | source-verified |

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | One entry per work-order tool; no placeholder/shadow duplicate; `TOOL_BY_NAME` uniqueness assertion at registry.ts:908-917. |
| Reachable | Pass (source) | All work-order tools phase `M/A/E`; resume reads phase `*` / `N`; capacity and qualification gates derive from state, not caller values. |
| Executed | Not verified | No dispatcher probe; source shows the scheduler is a live `TickSystem` with a Night block. |
| Effective | Pass (source) | Losers are queued with a reason, re-dispatched by `selectNextQueuedOrder`, and resumed through a closed set of conditions; enterprise round-robin prevents one enterprise monopolising a priority tier. |
| Observable / recoverable | Pass (source) | `get_work_order_resume`, `get_night_resume_plan`, `get_work_orders`, enabling tools and specific rejection codes (`phase_capacity`, `OPERATOR_EXHAUSTED`, `IMPLEMENT_INCOMPATIBLE`, `NOT_A_COVER`). |
| Settled / durable | Pass (source) | Fuel/wear posted once per binding via `postWorkOrderCosts`; paused-order age caps (`AUTO_CANCEL_PAUSED_DAYS=21`) survive phase/year boundaries through persisted day ordinals. |
| Repeatable | Pass (source) | Replaying a zone completion is a no-op (`zone-commit.ts#applyZoneCompletion`); same comparator on every tick. |
| Economical | Not established | No fixed-seed run executed. |

## Notes

- Arbitration is enterprise-aware in **ordering only**: `sortWorkOrders` groups by
  `order.enterpriseId ?? order.fieldId` and round-robins within a priority tier
  (work-orders.ts:1575-1601). `enterpriseId` is **never** used to partition capacity or cost
  (see stages 2 and 4). WORK_ORDER_DOMAINS are `crop|livestock|apiary|custom_hire` (work-orders.ts:141-148) - no `dairy`/`greenhouse` domain.
- This stage matches the prompt's "resolved since audit" note; none of it is re-reported as an
  open finding.
- No Critical/High finding in this stage; no runtime probe performed.
