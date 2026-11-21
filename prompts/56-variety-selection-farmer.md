# Prompt: The variety-selection farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a seed-variety matcher** whose edge is fit — ranking varieties against field stress and market destination each season and planting the right genetics on the right acres. The purpose is to find out whether this narrower variety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — Varieties and soil grading (rankings, yield multipliers, compaction, stone damage).
- `lat.md/crops.md` — Yield and harvest (stress factors the variety must survive), Crop quality and rotation memory.
- `lat.md/machinery-labor.md` — Inputs and upkeep (seed orders, refuge checks, supplier shocks).
- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation (refuge, stewardship audits).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — inputs and planting tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a variety-matched planting is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this well-matched farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent ranks varieties per field, orders seed with refuge compliance, and plants matched genetics without saved-trait violations. It does not manage fertility, irrigate, or market — variety fit is the whole edge, and unlike the planting-window farmer it tests what is planted rather than when.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status` soil classes; does the agent see class, compaction, and stress history per field?
2. **Ranking** — variety lists and rankings against field conditions and market destinations.
3. **Ordering** — seed orders with deposits, refuge checks, supplier shocks and strikes, stock caps.
4. **Planting** — matched varieties settling into stands with class-scaled yield potential.
5. **Stewardship** — refuge-share compliance, cleanout hours, saved-trait audit blocks.
6. **Soil interaction** — class multipliers, lime staleness, compaction uplift, and stone-damage probability on establishment.
7. **Profit** — does a fixed-seed 365-day year reward matched varieties and punish mismatches through yield and grade, or is selection cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a matched planting. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/varieties.ts#` (`rankVarieties`, `varietiesForCrop`), `src/farmbench/engine/soil-grading.ts#` (`soilClassYieldMultiplier`, `SOIL_CLASS_YIELD_MULT`, `compactionUplift`, `LIME_STALE_SEASONS`, `stoneDamageProbability`).
- `src/farmbench/engine/input-market.ts#` (`seedOrderDepositCents`, `seedOrderRefugeCheck`, `supplierOrderFill`, `SUPPLIER_PRICE_SHOCK_PROBABILITY`, `SUPPLIER_STRIKE_PROBABILITY`, `INPUT_STOCK_CAPS`), `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`.
- `src/farmbench/engine/specialty-contracts.ts#` (`refugeComplianceMet`, `REFUGE_REQUIRED_PCT`, `cleanoutHoursRequired`, `stewardshipAudit`), `src/farmbench/engine/yield.ts#` (`yieldPotential`, `soilMemoryYieldFactor`).
- Planting and input tools (`plant_field`, seed ordering) — are variety ids and refuge attestations expressible and validated against the closed catalog union?
- `src/farmbench/engine/observe.ts#buildObservation` — do rankings, stock shocks, and stewardship blocks surface with enabling tools before the wrong seed goes in the ground?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit planting timing, fertility, pest control, or marketing except where a variety decision directly changes them. The lens is whether variety selection is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/variety-selection-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
