# Stage 2 — Plan baseline

**Question:** does `recordFarmPlan` persist a first whole-farm plan as a real,
queryable baseline, as promised by `lat.md/runner-scripts.md#Whole-farm planning
and budgeting` (`runner-scripts.md:75-81`)?

## Source trace (file#symbol + live caller chain)

- **Live caller chain:**
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` (tool lookup/phase gate at
  `dispatcher.ts:1242-1283`, `tool.invoke` at `dispatcher.ts:1556`) →
  `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries[0].tool.invoke`
  (`registry/farm-plan.ts:18-58`) →
  `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (`farm-plan.ts:94-157`).
- **Validation and persistence.** `recordFarmPlan` rejects non-safe-integer or
  negative money with `VALIDATION_ERROR` (`farm-plan.ts:99-108`), rejects a
  duplicate same-year plan with `PRECONDITION_FAILED` (`farm-plan.ts:109-118`),
  enforces `MAX_FARM_PLANS` (`farm-plan.ts:119-121`, value `12` from
  `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS.maxFarmPlans:11`),
  validates acreage entries (`farm-plan.ts:122-128`), then writes
  `state.extendedSystems.farmPlan.plans` as an immutable new state
  (`farm-plan.ts:146-156`) with id `FARMPLAN-<year>-<n>`. The plan is an optional
  extension, canonically omitted when absent (`lat.md/state-model.md:5,11`), so
  the boundary hash is unaffected until it is filed.
- **Queryability.** `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries[1]`
  (`get_farm_plan_variance`, `registry/farm-plan.ts:61-99`) and `[2]`
  (`get_farm_plan_status`, `registry/farm-plan.ts:100-119`) read
  `state.extendedSystems.farmPlan.plans` through
  `src/farmbench/engine/farm-plan.ts#latestFarmPlan:203-224`,
  `#farmPlanVariance:171-201`, `#farmPlanBudget:81-91` and
  `#farmPlanAlerts:226-253`. The status tool returns `{ plans, current, alerts }`
  — a live read, not a notice.
- **Observation surface.** `src/farmbench/engine/observe.ts#buildObservation`
  includes `farmPlan: latestFarmPlan(state)` (`observe.ts:4021,4373`), so any
  client that receives the observation sees the filed baseline.

## What works

- The first plan is a real persisted record in `FarmState`, hash-stable, queryable
  by three tools and in the observation.
- It is advisory by design: it never reveals hidden yields/prices and never
  changes scoring (`farm-plan.ts:1-7`, `runner-scripts.md:79`). For this lens that
  is correct — an agent must not expect a profit effect from filing alone.
- `farmPlanAlerts` reports `farmplan:unfiled` only while no plan exists, avoiding
  recurring prompt noise once filed (`runner-scripts.md:81`).

## What is broken or missing for an agent

- **F5 (Low):** `acreageByEnterprise` keys are free-form — the engine accepts any
  non-empty key with a finite non-negative value (`farm-plan.ts:122-128`), and the
  registry tool merely filters to finite numbers (`registry/farm-plan.ts:31-38`).
  Typo'd enterprise names become silently meaningless budget rows.
- **F6 (Low):** the global `MAX_FARM_PLANS = 12` cap (`farm-plan.ts:119-121`) is
  checked before any pruning of older years; a long season with many amendments
  can be refused with `RECORD_CAP_EXCEEDED` even though the current year has room.

Both are advisory-quality issues for a single-pivot season (two plans), not
blockers. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence:** source-verified. Runtime not re-probed.
