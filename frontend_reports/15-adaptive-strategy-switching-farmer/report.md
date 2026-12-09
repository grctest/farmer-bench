# The adaptive strategy-switching farmer (uncertainty-driven pivots)

## Verdict

Playable with manual fallback - the Manual tool browser exposes the plan, monitoring, pivot, exit and carry-over tools, while Guided Farm offers only a handful of pivot buttons and no plan, trigger, exit or resume surface.

## Player loop

File a whole-farm plan, run a crop base, and watch weather, markets, programs and loss signals. When a trigger fires while the relevant window is still open, add an enterprise or capacity, re-scope or exit a failing line, and keep the earlier domains running. The loop repeats through carry-over (paused/overdue work orders) and ends with plan variance and terminal NAV; success is a positive year after switch costs, not maximizing one tech tree.

## Required actions

- Plan and monitor: `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`
- Pivot A (add enterprise): `manage_bees` (`establish`), `manage_poultry`, `buy_livestock`
- Pivot B (acquire capacity): `create_lease` or `buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`
- Pivot C (exit/re-scope): `cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `retire_enterprise`
- Carry-over: `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Record / amend farm plan | No | Yes | Agent can call | No plan editor in either human mode |
| Plan variance | No | Yes | Agent can call | No variance card |
| Profit levers / observation | No | Yes | Agent can call | Raw inbox only |
| Weather forecast / climate | Partial - today only in HUD | Yes (7-day card, `get_climate`) | Agent can call | No forecast or climate outlook in Guided |
| Market reports | No | Yes (`manage_markets`) | Agent can call | No market card |
| Events | No | Yes | Agent can call | No event feed or deadline linkage |
| Add bees / poultry | No | Yes | Agent can call | No apiary/poultry action in Guided |
| Buy livestock | Yes | Yes | Agent can call | Works |
| Acquire land / lease | No | Yes | Agent can call | No Guided pivot-to-land path |
| Hire worker / buy machine | Yes | Yes | Agent can call | Works |
| Activate work order | No | Yes | Agent can call | New capacity cannot be put to work in Guided |
| Cancel work order | No | Yes | Agent can call | No exit action |
| Terminate crop | Yes | Yes | Agent can call | Works |
| Terminate intercrop / land enterprise | No | Yes | Agent can call | No exit flow |
| Fire worker / sell machine | No | Yes | Agent can call | No exit flow |
| Retire enterprise | No | Yes | Agent can call | No retirement preview of obligations |
| Pause / resume / auto-resume | No | Yes (`set_resume_conditions`, `get_work_order_resume`) | Agent can call | No carry-over tray or overdue explanation |

## Critical gaps

- No plan surface. `record_farm_plan` and `get_farm_plan_variance` are registered in core but appear in neither Guided Farm nor a dedicated card in Manual; the player cannot see the plan they filed or compare it to actuals.
- No trigger feed. Guided Farm shows alerts and deadlines in the journal, but not the 7-day forecast, climate outlook, market report or event lifecycle that tell the player a window is closing. Weather is one HUD line.
- Pivot exits are Manual-only. `cancel_work_order`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine` and `retire_enterprise` have no Guided actions, and there is no preview of sunk costs, wages, lease obligations or asset disposal before committing.
- No carry-over UI. Paused or overdue work orders are invisible except in the work-order list; auto-resume decisions and resume conditions are raw forms.
- Adding an enterprise is not celebrated or explained: a new domain simply appears in the tool list. There is no "what changed / what to do next" card after a pivot.
- The AI cockpit cannot be given the adaptive plan, a pivot policy or an opening scenario; it launches a model and seed, not this strategy.

## Recommended UX

- Farm-plan card: create/amend the plan, show variance by enterprise, and offer a re-baseline action.
- Signal feed: 7-day weather, climate outlook, market report and event cards, each with a "window closes in N days" chip and an action link.
- Pivot board: current enterprises as cards with add/exit/re-scope buttons that preview sunk cost, obligations and expected domain activation.
- Work-order resume tray: paused/overdue orders, reason, auto-resume decision and one-click resume/cancel.
- Post-pivot summary: what domain activated, what changed in cash/NAV, and the next enabling tool.
- Add a strategy note field to AI job launch (or a scenario picker) so an AI run can be pointed at a pivot policy.

## Priority

P1: farm-plan card and pivot exit actions with previews. P2: signal feed and work-order resume tray. P3: post-pivot summary and AI strategy input.

## Acceptance script

1. Open `/game`, start a farm, and file a plan with `record_farm_plan` from Manual.
2. Look for the plan in the UI; record that it is absent, then read `get_farm_plan_variance` from Manual.
3. Read the 7-day forecast and an event; note the closing window.
4. Pivot: buy bees (`manage_bees establish`) and hire a worker from Guided.
5. Confirm the apiary domain appears in the tool list; look for an onboarding card (record absence).
6. Exit the crop: terminate a crop from Guided and an intercropping enterprise from Manual; compare cash and obligations.
7. Pause a work order, set resume conditions, advance a day, and resume it.
8. Finish the year; check plan variance and NAV. Repeat one pivot cycle.

## Core dependencies (out of scope)

- `retire_enterprise target=livestock` clears herds without settling linked inventory, work orders or contracts - known F15-02 (Medium).
- Opening scenarios are limited to `standard` and seed-varied soil/machine variants; there is no multi-enterprise opening preset.
- Human sessions accept only `mode: 'manual'`; there is no advisor/copilot mode in the dashboard.
