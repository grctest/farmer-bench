# Prompt: The fuel-reserve-gating farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: fuel burn, tank reserve and delivery costs gate field work and post to the ledger rather than being display-only**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Fuel and logistics` — burn, bulk discounts, tank reserve and delivery cost.
- `lat.md/scheduler.md#Scheduling loop` — `runScheduler` posts fuel/wear costs and gates crop completion.
- `lat.md/machinery-labor.md#Inputs and upkeep` — input pricing and upkeep context for fuel as a real cost input.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what fuel gating and cost posting are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Quote and order fuel with `refuel`, drain tanks through work orders and `end_phase`, and inspect `get_machinery_status`, `get_inventory` and the ledger. Use a fixed-seed dispatcher probe (`createRun({seed:'1'})` → `createSession` → `invokeTool`, as in the fuel-logistics probes) for tank/ledger evidence. The audit is not about whether the farm is broadly profitable; it is about whether fuel burn, reserve and delivery are live, observable and correctly charged.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `get_machinery_status`, `get_inventory` and `buildObservation` show tank level, capacity, diesel stock and burn forecast?
2. **Quote and delivery** — does `fuelDeliveryCostCents` price a `refuel` order, post its cost, and land fuel on the right day and tank?
3. **Burn** — does `machineFuelBurnL` drive a real per-operation tank draw rather than a display number?
4. **Reserve floor** — is `FUEL_TANK_RESERVE_L` consumed by burn/refuel/gating, or just a dead constant?
5. **Work gating** — does a work order bind and run with an empty tank, or does the scheduler pause it until refuel?
6. **Cost posting** — does `runScheduler` post fuel cost tied to litres burned and delivered price, or a flat hourly charge?
7. **Economy** — does careful bulk buying and reserve management lower real cost and change throughput?
8. **Evidence and settlement** — does a fixed-seed year show fuel state changing decisions and cash, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the same litres may be expensed twice - the yard refuel debits `fuel_expense` against inventory, then the work-order burn debits `fuel` against inventory again - while the reserve floor already gates dispatch (`FUEL_EMPTY`) and caps burn. Specifically verify:

- `src/farmbench/engine/machinery.ts#machineFuelBurnL` — find its live caller; does it actually reduce the physical tank in the machinery tick?
- `src/farmbench/engine/machinery.ts#refuelTank` — find its live caller; is the fill/clamp duplicated inline in the logistics tool instead?
- `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` — is this constant consumed by any burn/refuel/gate, or is it a dead floor?
- `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` — find its live caller; does the charged price match the quote and the ledger posting?
- `src/farmbench/engine/scheduler/index.ts#runScheduler` — what fuel cost does it post and from what formula (tank delta/price vs flat hourly), and does it gate a dry tank?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_machinery_status`, `src/farmbench/engine/observe.ts#buildObservation` fuel view and `get_work_order_resume` must surface tank/reserve state, a dry-fuel recovery tool and the `fuel`/`fuel_expense` ledger postings before the agent commits work.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage, marketing, or livestock systems except where fuel gating or cost directly changes them. The lens is whether fuel burn, reserve and delivery are live, observable and correctly charged.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
