# Prompt: The beginning-farmer first-year farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a new farmer starts from thin capital and little or no owned land, secures a first lease and equipment, finances the first crop, and finishes one season solvent**. The purpose is to find out whether this start-up path works end-to-end through the public tool surface — not whether an established farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Parcels and ownership` and `lat.md/land-water.md#Leases` — first lease vs first purchase, down payments, rent installments.
- `lat.md/finance.md#Credit and debt` and `lat.md/finance-night.md#Lending and covenants` — credit applications, operating lines, denials, lender packages.
- `lat.md/machinery-labor.md#Acquisition and auctions` — used machinery purchase and leasing.
- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` — first farm plan and budget.
- `lat.md/information-programs.md#Insurance` — first-year crop insurance and deadlines.
- `lat.md/state-model.md#Opening scenarios` — the opening state a new farmer starts from.

From these documents first, understand what the benchmark says a beginning farm may do, what it can borrow, and what it must buy before its first harvest.

## 2. Adopt the persona

Adopt the perspective of an AI agent starting a farm with a modest cash balance, no owned land and little or no machinery. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Choose a first lease or small parcel, arrange credit, acquire used capacity, buy inputs, insure the crop, plant, care for the crop, harvest, store or sell, and repay what is due. Record every decision and the cash path that makes the first year viable.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real cash/asset/ledger effect, not a notice-only result):

1. **Orientation** — does `get_observation` / status tools expose available capital, land, leases, machinery, inputs and the next enabling tool to a new farmer?
2. **Credit** — can the agent apply for/deny credit (`request_credit`, `file_lender_package`, `borrow_operating_line`, `record_credit_denial`), and do the terms, collateral and limits reconcile?
3. **First tenure** — can it sign a first lease (`create_lease`) or buy a parcel (`buy_land`) and see the rent schedule, term, notice dates and down-payment/LTV floor?
4. **First capacity** — can it buy a used machine (`buy_machine`) or lease one (`lease_machine`), and does the condition/loan balance and depreciation stay honest?
5. **First plan** — can it file a first farm plan (`record_farm_plan`) and see the budget and cash-flow projection (`project_cash_flow`) before spending?
6. **First inputs** — can it order seed, fertilizer and fuel (`order_input`) inside the cash and credit envelope?
7. **First insurance** — can it enrol in crop insurance (`enroll_insurance`) before the sales/closing deadline, and does the premium reconcile?
8. **First season** — plant, tend, harvest and sell a crop through the normal work-order, weather, drying and settlement paths without inherited assumptions from an established farm.
9. **First debt service** — do rent, loan, input and living obligations settle on time from the real ledger, and does a missed payment have a real consequence?
10. **Evidence** — does a fixed-seed 365-day start-up season show the path is viable and observable, or is the first-year loop cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the first-year path is actually reachable from the opening state and whether any guard silently assumes an established farm. Specifically inspect:

- `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents`, `#PARCEL_MAX_LTV_PCT`, `#parcelClosingCostsCents`
- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#leaseRentDueToday`, `#leaseInstallments`, `#leaseNoticeRequiredDay`
- `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`, `file_lender_package`, `record_credit_denial`, `pledge_collateral`)
- `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`)
- `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `#farmPlanBudget`
- `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`, deadlines)
- `src/farmbench/engine/facade.ts#createRun`, `src/farmbench/engine/observe.ts#buildObservation` — confirm the opening state exposes the start-up prerequisites rather than hiding them.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the first-year start-up path. Do not audit the full farm economy beyond what the opening state can reach. Do not weaken a credit, lease or insurance guard; report the gap instead. Expected rejections (credit denied, insufficient down payment) are successful outcomes; a silent bailout is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/beginning-farmer-first-year/` under `prompt_results/`. Within it create markdown documents mapping each stage of this first-year loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed first-year exercise showing the observed result.
