# Prompt: The machinery-auction farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: hammer from book, condition, hours, age and seeded noise; reserve failure and relist cost**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — machine book value, condition, engine hours and sale paths.
- `lat.md/events-markets.md` — how auctions, reserves and relist events are published to the agent.
- `lat.md/scoring.md` — how auction proceeds and relist cost affect scored NAV.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a machinery auction is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this auction-driven farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent lists a machine, reads the hammer estimate from book, condition, hours, age and seeded noise, sets a reserve, and handles a reserve failure and relist. It confirms the hammer price actually settles to cash and that relist cost is charged. The audit is not about whether the farm is broadly profitable; it is about whether auction value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface auction lots, reserve guidance and hammer estimates before listing?
2. **Hammer inputs** — trace `auctionRealisedGrossCents`; do book, condition, hours, age and seeded noise all move the hammer?
3. **Reserve gate** — `auctionMeetsReserve`: does a failed reserve actually block settlement?
4. **Settlement** — `auctionSettlement`: is the hammer posted to cash and the machine removed from state?
5. **Relist cost** — `AUCTION_RELIST_COST_CENTS`: is the fee charged on a failed reserve, and is the relist tool reachable?
6. **Auction tools** — call `auctionToolEntries` entries through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.
7. **Determinism** — rerun with the same seed; is seeded noise reproducible and does the same hammer settle twice?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `auctionRealisedGrossCents`, `auctionMeetsReserve` and `auctionSettlement` may be pure valuation helpers whose result never reaches cash, while `AUCTION_RELIST_COST_CENTS` is never charged. Specifically verify:

- `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`, `#AUCTION_RELIST_COST_CENTS` — find live callers for each and confirm settlement uses them.
- `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` — are listing, bidding and settle actions all exposed and reachable?
- `MACHINE_IN_USE` — does the auction path block a machine bound to a live work order?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit direct equipment sale, repair physics or field work except where a machinery auction directly changes them. The lens is whether the auction is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
