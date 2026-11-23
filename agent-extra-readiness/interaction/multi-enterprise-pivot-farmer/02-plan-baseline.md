# Stage 2 — Plan baseline

## Question

Does the first whole-farm plan persist as a real, queryable baseline before any pivot occurs?

## Intended contract (docs)

`lat.md/runner-scripts.md#Whole-farm planning and budgeting` (lines 55–59): `recordFarmPlan` files one plan per year with revenue, expense, capital and acreage assumptions; `farmPlanBudget` exposes a transparent margin/cash need; tools `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status`. The plan "never reveals hidden yields or prices and never changes scoring."

## What works

- Live caller chain is intact for filing: `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries:18` (tool `record_farm_plan`, line 22, `invoke` at 39) → `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94`, which writes `extendedSystems.farmPlan.plans` (lines 146–156). `farmPlanToolEntries` is spread into the canonical registry at `src/farmbench/tools/registry.ts:157`.
- Seed-1 probe filed a day-1 plan through the dispatcher: result `ok:true, code:"OK"`, id `FARMPLAN-0-1`, revenue 50,000,000c, expense 30,000,000c, capital 20,000,000c, acreage `{corn:120, soybeans:80}`, budget margin 20,000,000c / total cash need 50,000,000c / planned acreage 200.
- Persistence is real: `state().extendedSystems.farmPlan.plans` contained `FARMPLAN-0-1` after the call, and `get_farm_plan_status` returned it both in `plans[]` and as `current`.
- The baseline is queryable: `#get_farm_plan_variance` live path `registry/farm-plan.ts:71-97` → `#farmPlanVariance:172` (which calls `buildFinancialReport`, `upcomingObligationItems` and `buildBalanceSheetReport`); the probe confirmed a later variance call resolves to the latest plan.
- The plan is not purely cosmetic: `src/farmbench/tools/registry/finance-credit.ts:152-158` derives `farmPlanFiled` from `state.extendedSystems.farmPlan.plans.length`, and `src/farmbench/engine/credit.ts#creditDecision:208` gates `government_direct`. Probe: `request_credit government_direct` before filing → `CREDIT_DENIED / FILING_REQUIRED`; after filing → approved, `loanId CREDIT-government_direct-CRD-0-1-1`, `rateBps 538`. (The published "never changes scoring" contract still holds; this is an economic decision, not a score change.)
- Filing a duplicate same-year plan without `amend` is rejected `PRECONDITION_FAILED` (`farm-plan.ts:112-118`), so the baseline cannot be accidentally clobbered.

## What is broken or missing for an AI agent

- The status/variance tools that prove the baseline exists are outside the 200-name text prompt slice (stage 1 evidence). A text-only caller can file a plan but cannot see the query tools advertised.
- The provider argument cheat-sheet at `src/farmbench/providers/prompt.ts:140` lists only `record_farm_plan: ['plannedRevenueCents', 'plannedExpenseCents']`; `capitalIntentCents` and `acreageByEnterprise` are omitted even though the handler accepts them and the fallback schema exposes them.
- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` never mentions the `amend` argument or re-baselining at all, so the documented "one plan per year" reads as permanently immutable (see stage 7).

## Fix

1. Promote the two plan read tools into the text prompt (stage 1 fix 1).
2. Extend the cheat-sheet entry to `['plannedRevenueCents', 'plannedExpenseCents', 'capitalIntentCents', 'acreageByEnterprise', 'amend', 'note']` at `src/farmbench/providers/prompt.ts:140`.
3. Update `lat.md/runner-scripts.md#Whole-farm planning and budgeting` to describe `FarmPlanInput.amend` and the `supersedes`/`revision` linkage (documentation change, deliberately not made by this audit).

## Evidence citations

`src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries:18`, lines 39, 71–97, 110–117; `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94`, `#farmPlanBudget:82`, `#farmPlanVariance:172`; `src/farmbench/tools/registry.ts:157`; `src/farmbench/tools/registry/finance-credit.ts:152-158`; `src/farmbench/engine/credit.ts#creditDecision:208`; `src/farmbench/providers/prompt.ts:140`; probe fields `baselinePlan.result`, `baselinePlan.status`, `baselinePlan.storedPlans`, `baselinePlan.duplicateWithoutAmend`, `credit-probe.beforePlan/afterPlan`.
