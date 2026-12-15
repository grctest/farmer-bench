# Prompt: The spot-sale anti-mint farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: caller-supplied prices are rejected and the engine quote rules, so no path may mint cash**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — markets, bids and the report rhythm that feeds an engine spot quote.
- `lat.md/marketing-channels.md` — the spot-sale path from a held lot to a settled receipt.
- `lat.md/compliance-trade.md` — trade integrity and documents that constrain what may be sold.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a caller-safe spot sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this caller-safe spot-sale farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent lists saleable lots, reads the live buyer bid, invokes `sell_spot` with identifiers and quantity only, and reconciles the ledger to prove cash rose by exactly the engine quote minus friction. It never supplies a price field, and it treats any path where a caller assertion changes proceeds as a mint defect. It does not contract forward, ticket at an elevator or run processing. The audit is not about whether the farm is broadly profitable; it is about whether engine-quoted sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the market reads surface lot IDs, grade and the live buyer bid before any sale?
2. **Tool exposure** — is `sell_spot` registered, routed by the dispatcher and callable from a fixed-seed run?
3. **Parameter rejection** — does the sale schema strip or reject a caller `priceCents` or quote field, with an error naming the enabling tool?
4. **Engine quote** — trace `sellSpotLot` and `counterpartySalePriceCents` to the single authoritative per-unit price actually paid.
5. **Friction** — trace `spotSaleFrictionCents`; are fees deducted from proceeds rather than merely displayed?
6. **Livestock price aliases** — inspect `PRODUCT_PRICE_ARGS`; can a caller smuggle a price through a livestock sale alias and bypass the quote?
7. **No-mint invariant** — compare cash, receivables, inventory and NAV; is there any transition where cash appears without a matching asset leaving?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `sellSpotLot` may be a pure quote helper whose price is bypassed by a caller-supplied price on a livestock sale alias via `PRODUCT_PRICE_ARGS`. Specifically verify:

- `src/farmbench/engine/markets.ts#sellSpotLot` — find its live callers; is it the price the sale tool settles from?
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` — is it exposed, reachable and settled through the dispatcher?
- `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` — does the engine-derived quote override any caller value?
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS` — does this allow a caller price into a sale path?
- `src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents` — is the fee applied to the settled cash?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit forward contracting, elevator ticketing or processing except where a spot sale directly changes them. The lens is whether the anti-mint quote rule is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
