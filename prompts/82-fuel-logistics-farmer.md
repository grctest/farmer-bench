# Prompt: The fuel-logistics farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a fuel quartermaster** whose edge is never-empty tanks at the lowest price — buying bulk on discount tiers, keeping the yard tank above reserve, paying delivery where it beats stockout, and accounting for weight uplift on burn. The purpose is to find out whether this narrower fuel tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Fuel and logistics (burn, bulk discounts, tanks, reserves, delivery, weight uplift).
- `lat.md/finance.md` — Ledger postings for fuel buys, delivery fees, and burn.
- `lat.md/scheduler.md` — Capacity (fuel as a work-order prerequisite).
- `lat.md/events-markets.md` — Supply shocks (fuel availability and price effects).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — machinery/fuel tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a fuel-secure operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this always-fuelled farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys bulk on tier breaks, refuels the yard tank before windows, never breaches reserve, and times delivery against fieldwork. It does not tune machines, schedule work, or trade — fuel logistics are the whole edge, and unlike the maintenance-shop farmer it tests supply and price rather than repair.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — tank levels, machine burn rates, upcoming fieldwork; does the agent see demand before windows?
2. **Bulk tiers** — bulk discount rates and tier breaks on delivered fuel.
3. **Yard tank** — tank capacity, reserve floors, and refill timing.
4. **Delivery** — delivery costs versus stockout and delay risk.
5. **Burn accounting** — per-operation burn, weight uplift on heavy machines, and ledger posting.
6. **Shock cover** — supply-shock price and availability effects bridged by inventory.
7. **Profit** — does a fixed-seed 365-day year reward bulk discipline and punish stockouts through cost and stalled work, or is fuel cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block fuelled fieldwork. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/machinery.ts#` (`machineFuelBurnL`, `fuelBulkDiscountRate`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelDeliveryCostCents`, `defaultFuelCapacityL`, `refuelTank`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `machineWeightFuelUpliftPct`).
- `src/farmbench/engine/supply-shocks.ts#` (`supplyShockPriceMultiplier`, `rationedSupplyQuantity`) on fuel, and scheduler capacity paths treating fuel as a prerequisite.
- Fuel purchase/refuel tools in `src/farmbench/tools/registry/machinery.ts#` — are quantity, timing, and delivery arguments expressible and posted?
- `src/farmbench/engine/observe.ts#buildObservation` — do tank levels, burn forecasts, and shock warnings surface with enabling tools before a window stalls for fuel?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit machine repair, work scheduling, input purchasing beyond fuel, or marketing except where a fuel decision directly changes them. The lens is whether fuel logistics are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/fuel-logistics-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
