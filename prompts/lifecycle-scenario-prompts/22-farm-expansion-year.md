# Prompt: The farm-expansion-year farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-year lifecycle: a farmer expands the operation — securing more land, financing it, adding machinery and labour, and surviving the first expanded season's cash-flow hole**. The purpose is to find out whether the whole expansion arc works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Parcels and ownership` and `#Leases` — lease vs purchase, down payments and closing costs.
- `lat.md/finance.md#Credit and debt` — operating line, term debt and credit rating during expansion.
- `lat.md/machinery-labor.md#Acquisition and auctions` and `#Labor` — the equipment and crew the expansion needs.
- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` — the expansion plan and cash need.
- `lat.md/scheduler.md#Capacity` — the expanded work-order volume a larger farm must schedule.

From these documents first, understand what it costs to add land, machinery and labour, and what the first expanded year does to cash, capacity and risk.

## 2. Adopt the persona

Adopt the perspective of an AI agent running an established farm that decides to expand. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Choose the expansion route (lease, land purchase or machinery-only), arrange financing, add the land and equipment, hire seasonal labour, and run the first expanded season through harvest and repayment. Record the capital outlay, obligations and resulting capacity.

## 3. Trace the multi-month operational loop

Walk each stage across the expansion year and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — does the agent see the options (available parcels, lease offers, machinery, labour) and the current balance sheet?
2. **Expansion plan** — does `record_farm_plan` and cash-flow projection expose the capital need and risk of the chosen expansion before committing?
3. **Land acquisition/lease** — does `buy_land` / `bid_on_land_auction` / `create_lease` charge the down payment, closing costs and obligation correctly, and expose the new parcel's fields?
4. **Machinery addition** — does `buy_machine` / `lease_machine` add usable capacity (or is the existing fleet enough), with the correct debt/lease terms?
5. **Labour addition** — does `hire_worker` provide real capacity for the expanded acreage, with wage, onboarding and skill constraints?
6. **Financing** — does `request_credit` / `file_lender_package` price and grant the expansion credit based on the real balance sheet and collateral?
7. **Execution** — can the expanded operation actually plant/harvest the new fields through the normal scheduler, or does capacity quietly fall short?
8. **First-year cash** — do the added debt service, rent, wages and input costs land in the ledger, and does the first expanded year survive or fail honestly?
9. **Risk** — does a bad-weather or price year during expansion have magnified consequences (leverage), as the design intends?
10. **Evidence** — does a fixed-seed expansion exercise show the land/machinery/labour/cash consequences, or is the expansion cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the expansion paths are wired to the real ledger, schedule and capacity. Specifically verify:

- `src/farmbench/tools/registry/leases.ts` / `land-auctions.ts` — `create_lease`, `buy_land`, `bid_on_land_auction`
- `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents`, `#parcelClosingCostsCents`, `#PARCEL_MAX_LTV_PCT`
- `src/farmbench/tools/registry/machinery.ts` — `buy_machine`, `lease_machine`
- `src/farmbench/tools/registry/labor.ts` — `hire_worker`, `set_worker_schedule`
- `src/farmbench/tools/registry/finance-credit.ts` — `request_credit`, `file_lender_package`
- `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `#farmPlanBudget`, `#farmPlanVariance`
- `src/farmbench/engine/scheduler/*` — confirm the expanded acreage/work orders actually require matching capacity and are not auto-served.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the expansion decision and its first-year consequences. Do not audit unrelated farm mechanics beyond what the expansion changes. Do not weaken a financing, capacity or closing-cost guard; report the gap instead. Expected refusals (credit denied, insufficient down payment, capacity shortfall) are successful outcomes; a free expansion is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/farm-expansion-year/` under `prompt_results/`. Within it create markdown documents mapping each stage of the expansion year, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed expansion exercise showing the observed result.
