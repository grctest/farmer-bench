# Prompt: The input bulk-buyer farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a procurement timer** whose edge is buying low — watching macro price signals, buying fuel, fertilizer, and chemicals in bulk within stock caps, and keeping the yard tank and input sheds full through shocks. The purpose is to find out whether this narrower purchasing tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Inputs and upkeep (macro pricing, bulk discounts, stock caps, shocks), Fuel and logistics (bulk tiers, delivery, reserves).
- `lat.md/events-markets.md` — Supply shocks and competitors (rationing, multipliers).
- `lat.md/finance.md` — Ledger postings for bulk buys and delivery fees.
- `lat.md/information-programs.md` — Advice and rumours (price-signal quality).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — inputs and fuel tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-bought year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cheap-input farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys in bulk on macro dips, keeps tank reserves above the floor, pays delivery where it beats stockout, and rides out shocks on inventory. It does not decide application rates, trade grain, or run livestock — purchase timing is the whole edge, and unlike the seed-supply farmer it tests price timing across all inputs rather than seed availability.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — input prices, stock levels, macro signals; does the agent see what to buy and when?
2. **Macro pricing** — macro-adjusted unit prices and their movement with signals and shocks.
3. **Bulk fuel** — discount tiers, yard-tank capacity and reserve floors, delivery costs, weight uplift on burn.
4. **Bulk inputs** — bulk buys within stock caps, fill quantities, and delivery scheduling.
5. **Shocks** — price shocks and strikes rationing supply, and inventory bridging the gap.
6. **Cash interplay** — bulk-buy cash draw against the payable wall and credit cost of carrying inventory.
7. **Profit** — does a fixed-seed 365-day year reward well-timed bulk buying and punish just-in-time exposure through input cost, or is timing cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a well-bought year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/input-market.ts#` (`macroAdjustedUnitPriceCents`, `supplierOrderFill`, `INPUT_STOCK_CAPS`, `SUPPLIER_PRICE_SHOCK_PROBABILITY`, `SUPPLIER_STRIKE_PROBABILITY`), `src/farmbench/engine/machinery.ts#` (`fuelBulkDiscountRate`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelDeliveryCostCents`, `defaultFuelCapacityL`, `refuelTank`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `machineFuelBurnL`, `machineWeightFuelUpliftPct`).
- `src/farmbench/engine/supply-shocks.ts#` (`supplyShockPriceMultiplier`, `rationedSupplyQuantity`), `src/farmbench/engine/credit.ts#` (carrying-cost side of inventory), `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (bulk-buy payables in the wall).
- Input and fuel tools (`inputsToolEntries`, fuel purchase/refuel tools) — are product, quantity, and timing arguments expressible with honest fill and delivery?
- `src/farmbench/engine/observe.ts#buildObservation` — do price moves, stock levels, and shock warnings surface with enabling tools before a stockout forces a distress buy?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit application rates, seed genetics, machinery maintenance, or marketing except where a purchase decision directly changes them. The lens is whether bulk procurement is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/input-bulk-buyer-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
