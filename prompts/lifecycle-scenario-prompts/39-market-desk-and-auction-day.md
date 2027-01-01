# Prompt: The market-desk and auction-day farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a farmer sits down at the market desk before selling grain or bidding at an auction, reading the spot quote, futures curve, options, contract status, transaction friction and auction quote**. The purpose is to find out whether the pre-trade information surface is honest and actually informs the trade — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a quote or curve that no order reads is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Advice-led spot decisions`, `#Elevator and freight`, `#Resting limit orders` — spot basis, hauling and price bounds.
- `lat.md/marketing-channels.md#Specialty contracts` — contract status and premiums.
- `lat.md/events-markets.md#Markets and prices` and `#Contracts and futures` — futures curve, options and contract pricing.
- `lat.md/enterprise-economics.md#Options and negotiation` — option/holding cost and contract terms.
- `lat.md/finance-night.md#Tax and obligations` — transaction-friction/cash settlement.

From these documents first, understand what each quote means, which fee/friction applies to a trade, and how a contract's status changes the sell/bid decision.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer weighing a sale or an auction bid. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Read the spot quote, futures curve, option contracts, specialty-contract status, transaction friction and auction quote; then make the sale/bid and confirm the executed price matches the quoted surface (minus documented friction). Repeat on a second day to verify the quotes move with the day's market.

## 3. Trace the multi-day loop

Walk each stage and check that the quote actually matches the trade (not a decorative read):

1. **Spot quote** — does `get_spot_quote` show the run-day price, basis and unit used by `sell_spot` on the same day?
2. **Futures curve** — does `get_futures_curve` expose the contract months/curve the hedge and roll tools price from?
3. **Options** — does `get_option_contracts` show strike/premium/expiry that the buy/future tools can actually purchase?
4. **Contract status** — does `get_specialty_contract_status` show live/delivered/shortfall state that the settlement path uses?
5. **Transaction friction** — does `get_transaction_friction` expose the bid/ask spread, fee and slippage that a trade should actually charge?
6. **Auction quote** — does `get_auction_quote` show the reserve/value and prior bid that `bid_on_land_auction` or the machinery auction uses?
7. **Consistency** — do the quotes agree with the executed price/settlement when the farmer acts (no stale or divergent number)?
8. **Day change** — do the reads move with the next day's market rather than caching the previous day?
9. **Evidence** — does a fixed-seed desk exercise show the quote→trade reconcile, or are the readouts boilerplate?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that each quote read calls the same pricing authority as the trade handler. Specifically verify:

- `src/farmbench/tools/registry/quotes.ts` — `get_spot_quote`, `get_futures_curve`, `get_option_contracts`, `get_auction_quote`, `get_specialty_contract_status`
- `src/farmbench/tools/registry/markets.ts` — `get_transaction_friction`; `src/farmbench/engine/transaction-friction.ts#bidAskSpreadCents`, `#transactionFeeCents`, `#slippageCents`, `#machineFlipNetCents`
- `src/farmbench/engine/market-system.ts` — spot/futures pricing and option valuation
- `src/farmbench/engine/marketing-contracts.ts` — contract status
- Confirm no quote path uses a hard-coded or caller-supplied price that differs from the trade path.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the pre-trade read surface and its agreement with execution. Do not audit unrelated market mechanics beyond the quotes and friction. Do not weaken a pricing or friction guard; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/market-desk-and-auction-day/` under `prompt_results/`. Within it create markdown documents mapping each quote to its trade path and observed values, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-read notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed desk exercise showing the observed result.
