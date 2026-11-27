# Prompt: The land-auction farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: reserve from soil and commodity cycle with deterministic neighbour bids and sealed-bid clearing**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — parcels, soil quality and lease/land auction paths.
- `lat.md/events-markets.md` — how auctions, bids and clearing outcomes are published.
- `lat.md/catalog-domains.md` — commodity cycles and catalogued land/lease domains that feed a reserve.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a land auction is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this land-auction farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the auction listing, derives a reserve from soil and commodity cycle, inspects deterministic neighbour bids, submits a sealed bid and checks the clearing result against cash and parcel state. It does not chase equipment auctions, crop marketing or home life; land-auction clearing is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether land-auction value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface land auctions, reserve guidance and neighbour bids before bidding?
2. **Auction tools** — call `landAuctionsToolEntries` and `get_land_auctions` through the dispatcher; is a bid/settle action also exposed?
3. **Reserve derivation** — `leaseAuctionReserveCentsPerAcre`: do soil and commodity cycle actually determine the reserve?
4. **Neighbour bids** — `neighbourAuctionBids`: are bids deterministic under `--seed 1` and consumed by clearing?
5. **Sealed-bid clearing** — `settleLeaseAuction`: is the winning bid posted to cash and the lease/parcel state changed?
6. **Caller price** — attempt a caller-supplied price; confirm the engine-derived quote is authoritative and the caller price is rejected.
7. **Reserve failure** — verify that a bid below reserve fails explicitly and does not mutate state.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `leaseAuctionReserveCentsPerAcre` and `neighbourAuctionBids` may be advisory noise while `settleLeaseAuction` clears at a flat price, and the tool registry may expose only `get_land_auctions` with no live settle route. Specifically verify:

- `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `#get_land_auctions` — are bid and settle actions exposed and reachable, not just the read tool?
- `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` — find live callers; does the reserve gate clearing?
- `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids`, `#settleLeaseAuction` — do bids feed the settlement price?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit direct land sale, lease income accounting or field operations except where a land auction directly changes them. The lens is whether land-auction clearing is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
