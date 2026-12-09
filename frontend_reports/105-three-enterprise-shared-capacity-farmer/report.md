# The three-enterprise shared-capacity farmer

## Verdict
**Playable with manual fallback.** All work-order, capacity and enterprise tools exist in the dispatcher, but Guided Farm exposes only tillage through `start_work_order` and hides the arbitration lifecycle, so three-way contention can only be managed from Manual.

## Player loop
Activate three enterprises that genuinely share a resource (for example dairy, greenhouse and apiary contending for hands, cooler and power), hire a crew, queue work orders across them, watch one finite capacity pool, pause or reorder the losers, ride out the queue, settle each enterprise's output once, and confirm NAV holds all three asset buckets without double counting.

## Required actions
- Enterprises: `buy_livestock`, `create_housing`, `build_structure`, `buy_machine`, `manage_greenhouse`, `manage_bees`, `manage_livestock`, `hire_worker`, `manage_workforce`.
- Shared capacity and work orders: `get_action_capacity`, `start_work_order`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `reorder_work_order`, `cancel_work_order`, `get_work_orders`, `get_work_order_resume`, `set_resume_conditions`.
- Shared assets: `get_power_status`, `get_enterprise_status`, `get_infrastructure_status`, `refuel_generator`.
- Settlement and evidence: `get_nav_breakdown`, `get_herd_status`, `get_inventory`, `get_observation`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Activate three enterprises | Partial - animals only; no greenhouse/apiary verbs | Yes | Generic run only | Two of three enterprise families absent from Guided |
| Create/queue work orders | Partial - only tillage via `start_work_order` | Yes | No | No work-order board |
| Arbitrate (pause/resume/reorder/cancel) | No | Yes | No | Guided cannot manage contention |
| Read capacity | No | Yes - `get_action_capacity` to Inbox | No | No capacity meter |
| Shared cooler/power usage | No | Partial - power/infrastructure reads | No | No shared-asset cost view |
| Per-enterprise settlement and NAV | No - NAV total only | Partial - `get_nav_breakdown` | No | No per-enterprise P&L or NAV split |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No work-order board in Guided: orders are invisible except as side effects, and there is no pause, resume, reorder or cancel - the exact verbs arbitration needs. `start_work_order` is hard-wired to `operation: 'till'` in the Guided catalog, so other operations cannot be ordered there.
- No capacity meter: `get_action_capacity` is Manual-only, so the player cannot see the shared pool before committing.
- Guided lacks greenhouse and apiary actions entirely, so a three-enterprise mix cannot be built there.
- No enterprise-level financial view: cash/debt/NAV are farm totals, and no surface splits labour, power or cooler costs by enterprise.
- No seed/opening-scenario choice, no stance/observability control, and no practice mode in Guided.

## Recommended UX
- Add a **Work orders** board to Guided: queued/active/paused rows, operation, field or enterprise, resource needs, capacity bar, and pause/resume/reorder/cancel buttons.
- Add a **Capacity** meter showing hands, fleet hours and power available versus committed, fed by `get_action_capacity`.
- Turn the enterprise list into cards (dairy, greenhouse, apiary, etc.) with output, share of capacity and a NAV/P&L split from `get_nav_breakdown`.
- Add greenhouse and apiary action groups to the Guided catalog.
- Show shared-asset consumption (cooler hours, generator fuel, power draw) per work order even if core only settles it at farm level.
- Add seed/scenario/stance fields to session creation and a strategy prompt plus scenario selector to the AI cockpit.

## Priority
P1 - work-order arbitration and capacity visibility are general to any multi-enterprise farm, not just this scenario, and Guided currently hides both.

## Acceptance script
1. Start a Manual session and activate three enterprises (dairy, greenhouse, apiary) with housing and a crew.
2. Create three work orders in the same phase and confirm `get_action_capacity` shows one shared pool shrinking with each order.
3. Pause one order, reorder another, resume the paused one, and confirm the queue and `get_work_order_resume` output update.
4. Advance a phase and confirm each enterprise's output settled once and the shared asset was debited once.
5. Check `get_nav_breakdown` and confirm all three enterprise buckets are present once.
6. Open Guided Farm and document that only tillage work orders are possible and no capacity readout exists.

## Core dependencies (out of scope)
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- F105-01 (Medium, still open): shared-asset costs are debited once at farm level; no `enterpriseId`/work-order key splits fuel or wear across contending enterprises.
- Scheduler arbitration and capacity derivation live in `src/farmbench/engine/scheduler/` and `src/farmbench/engine/labor-system.ts`; this report does not re-audit them.
