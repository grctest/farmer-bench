# Prompt: The processing-and-auction-market farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cull-and-meat seller** whose edge is the outlet — routing spent layers, culls, and meat animals between processor slots and auctions, respecting capacity, commissions, and sale gates. The purpose is to find out whether this narrower outlet tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Movement, processing, and reportables (processor slots, auction fees, certificates, standstills).
- `lat.md/livestock.md` — Poultry lifecycle (spent-hen pricing), Dairy and processing.
- `lat.md/compliance-trade.md` — Food safety (withdrawal and quarantine gates on sales).
- `lat.md/events-markets.md` — Market report rhythm (live-animal weight-class advice).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock processing and sales tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-routed seller is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this best-price herd exit and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent compares processor slots against auctions net of fees, respects daily capacity, honours withdrawal and quarantine gates, and never accepts cull-cow money for a layer. It does not breed, feed, or process into finished goods — outlet choice is the whole edge, and unlike value-added processors it tests the raw-animal sale path rather than the curing or cheese line.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — sale-ready head, withdrawal/quarantine clocks, slot availability; does the agent see what can sell where?
2. **Processor path** — delivery slots against finite daily capacity, commission schedules, weight-graded meat pricing, spent-hen per-head pricing.
3. **Auction path** — bid spreads, auction fees, and net-versus-processor comparison.
4. **Sale gates** — withdrawal, quarantine, and reportable-standstill enforcement on both paths.
5. **Weight advice** — live-animal weight-class advice informing timing.
6. **Settlement** — cash postings net of fees with ledger balance preserved.
7. **Profit** — does a fixed-seed 365-day year reward outlet discipline and punish wrong-routing through net cash, or is outlet choice cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block best-price sales. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-processing.ts#` (`auctionFeeSchedule`, `processorDeliverySlots`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `AUCTION_BID_SPREAD_FRACTION`, and spent-hen versus weight-graded pricing paths).
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-health.ts#` (`checkLivestockSaleAllowed`, `withdrawalTicksRemaining`), `src/farmbench/engine/livestock-reportable.ts#` standstill interplay, `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`.
- `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`.
- `send_to_processing` and `sell_product`/auction tools — are species, head, slot, and lot arguments expressible with gates enforced and caller prices ignored?
- `src/farmbench/engine/observe.ts#buildObservation` — do slot calendars, fee previews, gate clocks, and weight advice surface with enabling tools before animals sell short or blocked?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit breeding, feeding, health programmes, or finished-goods processing except where an outlet decision directly changes them. The lens is whether processor-versus-auction routing is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/processing-auction-market-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
