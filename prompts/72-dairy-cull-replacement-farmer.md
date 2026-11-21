# Prompt: The dairy-cull and replacement farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a herd-turnover manager** whose edge is the replacement ladder — culling on value, rearing or buying replacements, and keeping every stall filled with a productive milker. The purpose is to find out whether this narrower turnover tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Genetics and breeding (cull values, replacement rates), Movement/processing (auction and processor paths).
- `lat.md/livestock.md` — Herds (housing caps, mortality), Dairy and processing (dry-off, cull timing).
- `lat.md/marketing-channels.md` — Elevator-style sale paths for cull and meat lots.
- `lat.md/finance.md` — Ledger postings for purchases, sales, and processing fees.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock purchase/sale/processing tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-turned herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fully-stocked herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent culls on value signals, sources replacements without inventing performance, respects housing caps and arrival standstills, and routes culls to the best-paying outlet. It does not select matings, score welfare, or process dairy — turnover is the whole edge, and unlike the breeding farmer it tests the buy-cull-replace loop rather than genetic gain.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd age, production, and value structure; does the agent see cull candidates and empty stalls?
2. **Cull signals** — cull values, dry-off timing, condition and SCC as cull drivers.
3. **Replacement sourcing** — buying or rearing replacements with honest baselines, housing-cap enforcement.
4. **Arrival discipline** — arrival standstills blocking quick resale, quarantine on entry.
5. **Cull outlets** — processor slots with finite daily capacity and commissions versus auction bid spreads and fees.
6. **Rate pressure** — replacement-rate economics balancing turnover cost against herd productivity.
7. **Profit** — does a fixed-seed 365-day year reward disciplined turnover and punish overholding or overpaying through productivity and cash, or is turnover cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a turned herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-breeding.ts#` (`cullValueCents`, `DEFAULT_CULL_WEIGHT_KG`), `src/farmbench/engine/livestock-genetics.ts#replacementRate`, `src/farmbench/engine/dairy-operations.ts#` (`shouldDryOff`, `dairyDryOffDue`).
- `src/farmbench/engine/livestock-processing.ts#` (`auctionFeeSchedule`, `processorDeliverySlots`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `AUCTION_BID_SPREAD_FRACTION`), `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/housing.ts#` (`HOUSING_KINDS`, `HOUSING_FULL`, `checkHousingCapacity`).
- `buy_livestock` and processing/sale tools (`send_to_processing`, `sell_product`) — are species, head, weight-grade, and slot arguments expressible with withdrawal and quarantine gates enforced?
- `src/farmbench/engine/observe.ts#buildObservation` — do cull signals, empty stalls, slot availability, and standstill clocks surface with enabling tools before a stall sits empty or a cull sells short?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit mate selection, ration formulation, health programmes, or milk processing except where a turnover decision directly changes them. The lens is whether cull-and-replace is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/dairy-cull-replacement-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
