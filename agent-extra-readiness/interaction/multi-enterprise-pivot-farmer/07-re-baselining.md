# Stage 7 — Re-baselining

## Question

After the pivot, does a second same-year plan supersede the first as the queryable baseline?

## Intended contract (docs)

`lat.md/runner-scripts.md#Whole-farm planning and budgeting` (lines 55–59) says `recordFarmPlan` files one plan per year and that variance is derived from the real ledger; it does not describe amendments. `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` (line 83) claims `recordFarmPlan` "forbids re-filing a plan for the year, so variance cannot re-baseline after a pivot" — a stale claim contradicted by the current implementation. `lat.md/agent-readiness.md#Post-v2 remediation pass` (line 25) lists "farm-plan amendments with re-baselined variance" as closed.

## What works

- Re-baselining is live and correct through the dispatcher. Live caller chain: tool `record_farm_plan` (`src/farmbench/tools/registry/farm-plan.ts:22,39`) passes `amend = input['amend'] === true` → `src/farmbench/engine/farm-plan.ts#recordFarmPlan:112-118,129-156` creates a successor with `revision: (previous.revision ?? 0)+1` and `supersedes: previous.id`.
- Seed-1 probe at day 180: filing again with `amend:true` returned `ok:true`, id `FARMPLAN-0-2`, `revision:1`, `supersedes:'FARMPLAN-0-1'`, `filedDay:180`, and the new acreage included `{bees:4, cattle:4}` alongside the original crops. Both plans remain stored; the original is retained, not overwritten.
- `src/farmbench/engine/farm-plan.ts#latestFarmPlan:204-224` filters superseded ids and picks the highest revision. Probe: `get_farm_plan_status` returned `current.id = FARMPLAN-0-2` with `alerts:1` (the amended-plan alert), and `get_farm_plan_variance` with no `planId` resolved to `FARMPLAN-0-2` and returned a live ledger-based variance (`actualExpenseCents 370764`, `equityCents 10308000`).
- Without `amend`, a second filing is correctly rejected `PRECONDITION_FAILED` (stage 2), so the supersession link is explicit rather than implicit.
- State validity after amendment: `{invariants:"ok", capabilities:"ok"}`.

## What is broken or missing for an AI agent

- **The `amend` requirement is undiscoverable for a text-only caller.** `src/farmbench/providers/prompt.ts:140` advertises only `plannedRevenueCents` and `plannedExpenseCents` for `record_farm_plan`; `amend`, `capitalIntentCents` and `acreageByEnterprise` are absent from the cheat-sheet even though the fallback schema includes them. The tool description mentions `amend:true`, but the text tool-name list and cheat-sheet are what a text caller reads.
- **`get_farm_plan_status` / `get_farm_plan_variance` are outside the 200-name text prompt slice** (indices 302/301; prompt probe: absent before and after the pivot), so an agent cannot discover the tools that prove the baseline superseded.
- **Documentation contradicts the implementation.** `lat.md/agent-readiness.md:83` says re-baselining is impossible; `lat.md/runner-scripts.md#Whole-farm planning and budgeting` omits it. This is a documentation defect only — the code path works.
- `FarmPlanInput.amend === true` with no prior plan returns `PRECONDITION_FAILED` (`farm-plan.ts:112-115`); an agent pivoting in a year it never baselined gets no hint about filing the first plan instead.

## Fix

1. Add `amend`, `capitalIntentCents`, `acreageByEnterprise` and `note` to the `record_farm_plan` cheat-sheet at `src/farmbench/providers/prompt.ts:140`.
2. Promote `get_farm_plan_status` and `get_farm_plan_variance` into `EXPANSION_TOOL_NAMES` (`prompt.ts:147-163`).
3. Update `lat.md/runner-scripts.md#Whole-farm planning and budgeting` and correct the stale `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` claim (documentation change, deliberately not made by this audit).
4. Optionally make the `PRECONDITION_FAILED` data include a `requires` hint (`record_farm_plan` without amend) so the recovery path is explicit.

## Evidence citations

`src/farmbench/tools/registry/farm-plan.ts:22,39-58,71-97,110-117`; `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94-157`, `#latestFarmPlan:204-224`, `#farmPlanVariance:172-201`, `#farmPlanAlerts:227-253`; `src/farmbench/providers/prompt.ts:140,147-163`; probe fields `rebaseline.result`, `rebaseline.status`, `rebaseline.variance`, `rebaseline.plans`, `rebaseline.currentId`, `rebaseline.validity`, `prompt-probe.toolNamesInText`.
