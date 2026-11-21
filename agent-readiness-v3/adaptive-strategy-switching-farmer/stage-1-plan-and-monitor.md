# Stage 1 — Plan and monitor

## Intended behavior

An adaptive operator files a whole-farm plan, reads the profit-lever catalog, climate and market reports, and watches observation alerts and deadlines before deciding to pivot. Intent lives in `lat.md/runner-scripts.md#Whole-farm planning and budgeting`, `lat.md/tool-catalog.md#Info, compliance, and systems` (`get_profit_levers`), `lat.md/events-markets.md#Market report rhythm` (`manage_markets`), and `lat.md/tools.md#Observations` (`opportunities`, `readiness`, `pendingInputs`, alerts, deadlines). Plans are caller-authored records that never reveal hidden truth and never change scoring (`src/farmbench/engine/farm-plan.ts:1-7`).

## What works now

- `record_farm_plan` files a plan (phase M/A/E) with a transparent budget; `get_farm_plan_variance` and `get_farm_plan_status` expose ledger-derived variance and status (`src/farmbench/engine/farm-plan.ts:82-91,159-201`; `src/farmbench/tools/registry/farm-plan.ts:18-121`).
- **FIXED:** variance now honours `planId`: `get_farm_plan_variance` resolves a requested id before falling back to `latestFarmPlan` (`src/farmbench/tools/registry/farm-plan.ts:73-79`). v1/v2's "planId ignored" is gone.
- **FIXED:** `get_profit_levers` and `visibleProfitOpportunities` now carry `id`/`label`/`tool`/`requires` and include bootstrap levers `bootstrap_herd`, `bootstrap_crew`, `bootstrap_land`, `bootstrap_machine` (`src/farmbench/engine/profit-opportunities.ts:192-214`). A seed-1 probe confirmed the bootstrap levers are present in `get_profit_levers`.
- **FIXED:** `get_climate` reports regime/history (`lat.md/weather.md`), `manage_markets action=report_calendar` exposes report days (`src/farmbench/tools/registry/market-rhythm.ts`), both reachable through the public dispatcher.
- `get_observation` publishes up to four relevance-ranked opportunities with prerequisites, plus a 60-day named-deadline horizon and a `report_crop_loss` enabling tool on the RMA Dec-10 cutoff (`src/farmbench/engine/observe.ts:43,49,947-977,1142-1149`).

## What is broken / missing now

- **NEW CRITICAL (N3):** `record_farm_plan amend:true` is advertised in the tool description (`src/farmbench/tools/registry/farm-plan.ts:26-27`) and appends a second plan for the current year with `revision`/`supersedes` (`src/farmbench/engine/farm-plan.ts:112-145`), but `assertFarmPlanState` enforces one plan per crop year (`src/farmbench/engine/state/invariants-extra.ts:1321-1343`, `years.has(plan.yearIndex)` at `:1325`). Seed-1 probe: file plan → amend → close phase ⇒ `TypeError: farm plan FARMPLAN-0-2 is invalid`. A single-plan control passed the same phase close. The post-v2 claim that re-baselining is fixed (`lat.md/agent-readiness.md:25`) is false in the current tree.
- `farmPlanAlerts` emits an "amended on day N" alert (`src/farmbench/engine/farm-plan.ts:231-239`) but is only counted by `get_farm_plan_status` (`src/farmbench/tools/registry/farm-plan.ts:116`), never rendered into observation alerts. Advisory: per `lat.md/runner-scripts.md#Whole-farm planning and budgeting` this was intentional to avoid prompt noise, so it is a disclosure nuance rather than a hard defect.
- Ordinary `obligations`/`scheduled` deadlines are still filtered to `NEAR_TERM_DEADLINE_DAYS = 3` (`src/farmbench/engine/observe.ts:46,955`); only the separately-projected `namedDeadlines` use the 60-day horizon.
- Notice projection is still a blind tail slice `state.notices.slice(-MAX_OBSERVED_NOTICES)` with `MAX_OBSERVED_NOTICES = 100` (`src/farmbench/engine/observe.ts:40,978-979`), so an older but still-relevant shock can be dropped.

## Exact fixes

1. **N3 (primary):** relax `assertFarmPlanState` to allow multiple plans per year when each later plan carries a valid `supersedes` pointing to an earlier plan id in the same year (and only one "active" plan per year). Concretely, replace `years.has(plan.yearIndex)` (`src/farmbench/engine/state/invariants-extra.ts:1325`) with a check that `plan.supersedes === undefined || ids.has(plan.supersedes)` and that at most one plan per year has no `supersedes`. Add a regression test that files a plan, amends it, runs a tick, and asserts invariants hold and `latestFarmPlan` returns the amendment.
2. Optionally spread `farmPlanAlerts` into `allAlerts` in `buildObservation` (`src/farmbench/engine/observe.ts` near `:940`) if amendment visibility in the prompt is desired.
3. Select notices by severity/recency rather than a 100-item tail, and widen the near-term deadline horizon for obligations if mid-season pivot deadlines must lead.
