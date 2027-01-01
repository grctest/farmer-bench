# Prompt: The whole-farm plan and variance farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a farmer writes a whole-farm plan at the start of the year, executes against it, revises it mid-season, and reconciles budget vs actual draw and income**. The purpose is to find out whether the plan → execute → variance loop works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` — the plan record, budget derivation, variance and alerting.
- `lat.md/finance.md#Ledger` and `lat.md/finance.md#Lifecycles and reports` — the ledger and financial report the variance reads.
- `lat.md/finance-night.md#Settlement trust boundaries` and `#Night and work-order wiring` — which obligations and postings settle into the variance.
- `lat.md/scoring.md#NAV and outcomes` — how NAV reports the same economic position.
- `lat.md/state-model.md#Active domains` — which domains a whole-farm plan can reference.

From these documents first, understand what a whole-farm plan records, what it may never change, and how variance is supposed to be derived from the real ledger.

## 2. Adopt the persona

Adopt the perspective of an AI agent running the farm through a full season. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. File a plan before acting (revenue, expense, capital and acreage assumptions), execute some operations, amend the plan after a mid-season change, and reconcile it with actuals. Confirm that the plan is an accounting record, not a scheduling or scoring back door.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real record/readout effect, not a notice-only result):

1. **Orientation** — can the agent discover the plan tools, the current-year filing status and the opening financial position before planning?
2. **Plan filing** — does `record_farm_plan` file one plan per crop year with revenue, expense, capital and acreage assumptions, and reject a duplicate unfiled/refiled conflict clearly?
3. **Budget derivation** — does the plan expose a transparent margin and cash need (`farmPlanBudget`) that matches the recorded assumptions?
4. **Revision** — can the agent amend/revert a mid-season plan (`amend` / `supersedes`) without corrupting the prior record or silently overwriting history?
5. **Variance** — does `get_farm_plan_variance` compare the plan against real financial reports, the upcoming-obligations wall and the balance sheet, per line and in total?
6. **Status and alerts** — does `get_farm_plan_status` report an unfiled year and a plan's freshness without emitting noisy recurring prompts?
7. **No side effects** — confirm filing a plan never creates/queues work orders, never reveals hidden yields or prices, and never changes scoring or NAV.
8. **Cash-flow linkage** — does `project_cash_flow` / `get_upcoming_obligations` agree with the plan's cash need and due dates?
9. **Repeat across years** — does a second plan year supersede the first cleanly and keep the variance lineage?
10. **Evidence** — does a fixed-seed season produce a plan → execution → variance trail that reconciles, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the plan helpers are wired and compare against the genuine reports. Specifically verify:

- `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `#farmPlanBudget`, `#farmPlanVariance`, `#farmPlanAlerts`
- `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` (`record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status`)
- `src/farmbench/engine/financial-report.ts#buildFinancialReport`, `#buildBalanceSheetReport`
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
- `src/farmbench/tools/registry/finance.ts` (`project_cash_flow`)
- Confirm the variance reads live ledger/report state after a Night settlement, and that no plan field can alter the scheduler or scoring.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the plan record, budget derivation, variance and status. Do not audit farm mechanics beyond what the plan references. Do not weaken a validation or guard; report the gap instead. Expected rejections (duplicate plan, missing field rates) are successful outcomes; a silent overwrite is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/whole-farm-plan-and-variance/` under `prompt_results/`. Within it create markdown documents mapping each stage of the plan loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed plan exercise showing the observed result.
