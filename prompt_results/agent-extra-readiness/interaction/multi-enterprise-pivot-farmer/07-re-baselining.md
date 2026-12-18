# Stage 7 — Re-baselining

**Question:** after the pivot, does a second same-year plan supersede the first as
the queryable baseline, as `lat.md/runner-scripts.md#Whole-farm planning and
budgeting` (`runner-scripts.md:81`) describes?

## Source trace (file#symbol + live caller chain)

- **Live caller chain:**
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`dispatcher.ts:1556`) →
  `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries[0].tool.invoke`
  (`registry/farm-plan.ts:28-58`) →
  `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (`farm-plan.ts:94-157`).
- **The rule.** `recordFarmPlan` computes `previous = current.at(-1)` for the
  clock's year (`farm-plan.ts:109-112`). If `input.amend === true` it requires a
  previous plan and otherwise returns `PRECONDITION_FAILED`; if `amend !== true`
  and a previous plan exists it also returns `PRECONDITION_FAILED`
  (`farm-plan.ts:112-118`). On success with a previous plan, the new plan carries
  `revision: (previous.revision ?? 0) + 1` and `supersedes: previous.id`
  (`farm-plan.ts:138-143`).
- **Baseline resolution.** `src/farmbench/engine/farm-plan.ts#latestFarmPlan`
  (`farm-plan.ts:203-224`) collects all `supersedes` ids, drops superseded plans,
  then reduces by highest `revision` to the current baseline. Live readers:
  `src/farmbench/tools/registry/farm-plan.ts#get_farm_plan_status`
  (`registry/farm-plan.ts:110-118`, returns `{ plans, current: latestFarmPlan,
  alerts }`), `#get_farm_plan_variance` (`registry/farm-plan.ts:71-98`), and
  `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:4021,4373`).
- **Alerts after amendment.** `src/farmbench/engine/farm-plan.ts#farmPlanAlerts`
  (`farm-plan.ts:244-252`) emits a single low `farmplan:amended` note (revision
  and day), not recurring noise (`runner-scripts.md:81`).

## What works

- With `amend: true`, the revised plan is a real new record in
  `extendedSystems.farmPlan.plans`; `latestFarmPlan` resolves it as the current
  baseline, so `get_farm_plan_status`, `get_farm_plan_variance` and the
  observation's `farmPlan` all show the post-pivot plan.
- The revision/supersedes chain is monotonic and queryable by `planId`; the old
  plan remains in `plans` for variance comparison, which is the intended design.
- The tool description explicitly teaches the mechanism: "Pass amend:true to
  re-baseline the current year with a supersedes link"
  (`registry/farm-plan.ts:26-27`).

## What is broken or missing for an agent

- **F1 (High): opaque, non-automatic re-baseline refusal.** If the agent simply
  re-calls `record_farm_plan` with the same year (the natural reading of "record
  a revised plan"), `recordFarmPlan` returns `{ ok:false, code:
  'PRECONDITION_FAILED' }` (`farm-plan.ts:116-118`) and the tool maps every
  failure to `{ state, code: result.code, data: {} }`
  (`registry/farm-plan.ts:51-57`). The failure carries **no** `enablingTool`,
  no existing plan id, and no `amend` hint; an agent can believe the re-file was
  lost or that the tool is broken. The only clue is in the tool description, not
  the response.
- **F6 (Low):** `RECORD_CAP_EXCEEDED` can still block an amendment once 12 plans
  exist, with no compaction of older years (`farm-plan.ts:119-121`).

**Fix:** F1 and F6 in [findings-and-fixes.md](findings-and-fixes.md). Concrete fix:
on the `PRECONDITION_FAILED` duplicate-year branch, return
`{ ok:false, code:'PRECONDITION_FAILED', data:{ existingPlanId: previous.id,
enablingTool:'record_farm_plan', hint:'pass amend:true to re-baseline year
<year>' } }` and propagate it through the tool instead of `data: {}`. Optionally
auto-amend when a caller supplies `supersedes` without `amend`.

**Evidence:** source-verified. Runtime not re-probed.
