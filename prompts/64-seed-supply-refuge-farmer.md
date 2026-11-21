# Prompt: The seed-supply and refuge farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a seed buyer** whose edge is supply — ordering the right seed with deposits and refuge compliance, surviving supplier shocks and strikes within stock caps, and never breaching trait stewardship. The purpose is to find out whether this narrower input-procurement tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Inputs and upkeep (prices, supplier shocks, stock caps, seed deposits, refuge checks).
- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation (refuge, stewardship audits).
- `lat.md/events-markets.md` — Supply shocks and competitors (rationing, price multipliers).
- `lat.md/enterprise-economics.md` — Varieties and soil grading (what the seed must match).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — inputs tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-supplied planting is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-short farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent orders seed early with deposits, passes refuge checks, holds buffer stock within caps, and reroutes around shocks and strikes. It does not choose varieties for agronomic fit, trade grain, or run livestock — supply security is the whole edge, and unlike the variety farmer it tests procurement rather than genetics.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — input stock, pending orders, supplier state; does the agent see shortages before planting?
2. **Ordering** — seed deposits, fill quantities, macro-adjusted pricing, delivery timing.
3. **Refuge** — refuge-share checks at order time and compliance at audit.
4. **Shocks** — supplier price shocks, strikes, rationed quantities, and rerouting.
5. **Caps** — stock caps bounding hoarding and their effect on buffer strategy.
6. **Stewardship** — saved-trait audit blocks on farm-saved seed.
7. **Profit** — does a fixed-seed 365-day year reward early, compliant ordering and punish late or short supply through planting delays and cost, or is procurement cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a supplied year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/input-market.ts#` (`macroAdjustedUnitPriceCents`, `supplierOrderFill`, `INPUT_STOCK_CAPS`, `SUPPLIER_PRICE_SHOCK_PROBABILITY`, `SUPPLIER_STRIKE_PROBABILITY`, `seedOrderDepositCents`, `seedOrderRefugeCheck`), `src/farmbench/engine/supply-shocks.ts#` (`createSupplyShockSystem`, `supplyShockPriceMultiplier`, `rationedSupplyQuantity`).
- `src/farmbench/engine/specialty-contracts.ts#` (`refugeComplianceMet`, `REFUGE_REQUIRED_PCT`, `stewardshipAudit`), `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`.
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (delivery scheduling, ETA notice identity) — are product, quantity, and timing arguments expressible?
- `src/farmbench/engine/scheduler/index.ts#runScheduler` and capacity paths — do input shortages block or queue planting work orders honestly?
- `src/farmbench/engine/observe.ts#buildObservation` (`pendingInputs`) — do stock levels, ETAs, shocks, and refuge blocks surface with enabling tools before planting stalls?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit variety agronomics, fertility rates, fuel purchasing, or marketing except where a seed-supply decision directly changes them. The lens is whether seed procurement is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/seed-supply-refuge-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
