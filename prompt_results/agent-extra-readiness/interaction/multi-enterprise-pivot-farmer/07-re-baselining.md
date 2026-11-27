# Stage 7 — Re-baselining

Persona step: file a second same-year plan after the pivot and check it supersedes the first as the queryable baseline.

## Source-verified

`recordFarmPlan` (`farm-plan.ts#recordFarmPlan:112-118`): with `amend: true` it requires an existing current-year plan and otherwise returns `PRECONDITION_FAILED`; a second non-amended plan in the same year is refused. On success it stamps `revision: (previous.revision ?? 0) + 1` and `supersedes: previous.id` (138–143). `latestFarmPlan` (204–224) filters out superseded ids before choosing the highest revision, so the amended plan is the queryable baseline. `farmPlanAlerts` (244–251) emits a low `farmplan:amended` event instead of repeated noise. The tools `get_farm_plan_variance` and `get_farm_plan_status` resolve through `latestFarmPlan`.

## Runtime probe (seed 1)

`record_farm_plan({amend:true, plannedRevenueCents:12000000, plannedExpenseCents:7000000, capitalIntentCents:2000000, acreageByEnterprise:{crops:120, livestock:20}, note:'post pivot'})` → `OK`, plan `FARMPLAN-0-2`, `revision:1`, `supersedes:'FARMPLAN-0-1'`. `get_farm_plan_status` then returned both plans with `current.id === 'FARMPLAN-0-2'` (budget margin 5,000,000¢).

## What works / what is broken

- **Works**: re-baselining is real, queryable and monotonic; the first plan remains in history for audit.
- **Broken / missing**: `recordFarmPlan` derives the new id from `plans.length + 1` (line 130) rather than from the superseded revision, so ids are globally sequential across years but not semantically tied to a plan lineage — acceptable but worth noting for replay diffing. Also, the plan is purely advisory and never changes scoring or gating (`lat.md/runner-scripts.md#Whole-farm planning and budgeting`), so a "re-baseline" cannot alter any decision; this is by design, not a defect.
- **Fix**: none required. If lineage queries are needed, add `planLineageId` to `FarmPlan` set from the original filing id.
