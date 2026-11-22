# Stage 6 — Amendment

## Intended behavior

When reality intrudes, the agent must be able to amend its plan with re-baselined variance: supersede the prior plan, keep a revision link, and compare against realised ledger results. `lat.md/crops#Tillage strategy and field plans` exposes `record_crop_plan` but does not describe amendment; the explicit re-baselining surface is the whole-farm plan tool group (`lat.md/tool-catalog#Crop and animal expansion` adds `farmPlanToolEntries`); `lat.md/finance#Ledger` and `lat.md/finance#Obligations, tax, and bankruptcy` supply the realised figures used for variance.

## What works now

- The whole-farm plan surface exists and the **variance read** works: `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status` are registered (`src/farmbench/tools/registry/farm-plan.ts:22/64/102`). Probe: filing a plan, then reading variance returned `{actualRevenueCents, actualExpenseCents, revenueVarianceCents, expenseVarianceCents, marginVarianceCents, upcomingObligationCents, equityCents}` from `farmPlanVariance` (`src/farmbench/engine/farm-plan.ts:172`), derived from the same ledger/obligation reports, as intended.
- `record_farm_plan amend:true` itself is accepted: probe returned OK with `{id:'FARMPLAN-0-2', revision:1, supersedes:'FARMPLAN-0-1', yearIndex:0}` and `get_farm_plan_variance` reads that latest revision correctly.

## What is broken or missing now

- **Amendment crashes the run (F-02, NEW, High).** After the OK amend, the very next `end_phase` threw `TypeError: farm plan FARMPLAN-0-2 is invalid` from `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1313`, throw at 1340). Root cause: the invariant rejects duplicate `yearIndex` via `years.has(plan.yearIndex)` (`invariants-extra.ts:1325`), while `recordFarmPlan` deliberately appends a second plan for the same year when `amend:true` (`src/farmbench/engine/farm-plan.ts:110-118`) with `latestFarmPlan` picking `.at(-1)` (`farm-plan.ts:204-211`). The two contracts are mutually exclusive. Probe-confirmed: a single (non-amended) plan advances a phase cleanly; an amended plan crashes every subsequent tick. This hard-blocks re-baselined variance for the persona.
- **Crop plans have no amendment or variance at all (F-08).** `recordCropPlan` (`src/farmbench/engine/crop-plan.ts:127`) silently drops any prior plan for the same field/year (`retained = plans.filter(prior => prior.fieldId !== plan.fieldId || prior.yearIndex !== clock.yearIndex)`, lines 155-159) and appends a fresh record with a new id. Probe: re-recording corn→soybean on `F-001` replaced `CROPPLAN-0-1` with `CROPPLAN-0-2`; no `amend` flag, `revision`, `supersedes` or variance is retained. `get_field_budget` (`field-work.ts:1280`) only returns the latest plan + a fresh assumption budget.
- **`cropPlanBudget` variance fields are unreachable (F-08).** The budget calculator accepts `reference?: CropPlanReference` and would emit `priceVsReferencePct` / `yieldVsReferencePct` (`crop-plan.ts:56-79`), but both tools call `cropPlanBudget(plan)` with no reference (`field-work.ts:1271` and `1297`). So no plan-vs-baseline variance is ever surfaced for crop plans.
- There is no way to re-baseline a plan against a mid-season pivot *and* keep the audit trail, because the one mechanism that does it (farm-plan amend) is the crashing one.

## Exact fixes

1. Fix the invariant: in `assertFarmPlanState` (`invariants-extra.ts:1313-1344`), drop the `years.has(plan.yearIndex)` uniqueness test (or key uniqueness on a `(yearIndex, revision)` pair) so multiple revisions per year are valid; validate instead that at most one plan per year has `supersedes === undefined`. This makes `record_farm_plan amend:true` survive the next tick. Add a regression test that files, amends, then advances a phase.
2. Add explicit crop-plan amendment: extend `CropPlan` (`crop-plan.ts:13`) with `revision?` / `supersedes?`, add `amend?: boolean` to the `recordCropPlan` input, and keep the superseded plan in the archive instead of filtering it out (`crop-plan.ts:155-159`) when amending; mirror the whole-farm amend preconditions (`farm-plan.ts:112-118`).
3. Add a `get_field_plan_variance` tool (or extend `get_field_budget`) that calls `cropPlanBudget(plan, reference)` with the agent's baseline and reports the variance fields already computed at `crop-plan.ts:114-122`.
4. Until fix 1 lands, document `record_farm_plan amend:true` as unavailable in `lat.md/crops#Tillage strategy and field plans` / tool descriptions so agents do not take a run-terminating action.
