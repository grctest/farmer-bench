# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The observation publishes `domains` and `capabilities` every phase
  (observe.ts:4366-4367), the current `farmPlan` when one exists
  (observe.ts:4372, `latestFarmPlan`), and `capacity`.
- `get_farm_plan_status` returns all plans plus the current one and an alert
  count (`src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`,
  farm-plan.ts:100-120).
- The pivot tools are discoverable through the registry: `buy_livestock`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts`), `manage_bees`
  (`src/farmbench/tools/livestock/apiary.ts`), `buy_machine`
  (`src/farmbench/tools/registry/machinery.ts`) and `buy_land`
  (`src/farmbench/tools/registry/leases.ts`), with `record_farm_plan` in the
  finance domain (farm-plan.ts:18-60).

## What is broken or missing

- `capabilities` covers only seven rows and omits `bees`/`farm` (see the
  domain-activation audit), so the orientation view can under-report what is
  active.
- No observation field shows the *next* pivot option or its cost; the agent must
  query each domain tool.

## Fix

- Add `bees`/`farm` capability rows and, optionally, an `availableActivations`
  list mapping domain -> enabling tool.
