# Prompt: The order and negotiation lifecycle farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a farmer places a resting order or futures position, changes their mind, reopens/withdraws a negotiation, and settles or cancels the resulting contract without leaving a stale obligation**. The purpose is to find out whether the order/negotiation lifecycle works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Resting limit orders` — order placement, amendment, cancellation and expiry.
- `lat.md/marketing-channels.md#Specialty contracts` and `#Forward contracts and collections` — contract settlement, cancellation and force majeure.
- `lat.md/events-markets.md#Contracts and futures` — futures position handling, margin and rolling.
- `lat.md/enterprise-economics.md#Options and negotiation` — negotiation sessions, reopen/withdraw and settlement.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` — the contract obligations a seller can default on.

From these documents first, understand the full lifecycle of an open order, futures position, negotiation session and contract, and what a safe retirement of each looks like.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer managing market and counterparty commitments. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Place a limit order and amend then cancel it before it fills; open a futures position, deposit margin and roll it; open a negotiation and then withdraw or reopen it; and settle/cancel a specialty contract. Verify every commitment closes cleanly and no stale obligation remains.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real cash/position/obligation effect, not a notice-only result):

1. **Orientation** — do `get_futures_positions`, `get_contract_settlement` and negotiation listings expose the live commitments and the next enabling tool?
2. **Limit orders** — do `place_limit_order`, `amend_limit_order` and `cancel_limit_order` update the resting order, release any reservation, and handle a fill vs cancel race deterministically?
3. **Futures margin** — does `deposit_futures_margin` move cash into the margin bucket correctly, and does a margin call fire before liquidation?
4. **Futures roll** — does `roll_futures` close the near contract and open the far one with the correct spread/carry, once and only once?
5. **Negotiation sessions** — do `open_negotiation` / `make_negotiation_offer` lead to `settle_negotiated_sale`, and do `reopen_negotiation` / `withdraw_negotiation` leave a real closed or reopened state?
6. **Specialty/forward contracts** — do `cancel_specialty_contract`, `sign_specialty_contract` and `get_contract_settlement` apply the documented fees/defaults, and does a cancelled contract stop being deliverable?
7. **Idempotency** — repeat each close/cancel call; confirm no double cash posting, no reopened zombie order and no double margin release.
8. **Records** — do closed/cancelled commitments leave an auditable record a later read can see?
9. **Interaction with sales** — confirm a closed order/negotiation cannot be used to settle a sale or mint a delivery, and a cancelled contract does not still reserve grain.
10. **Evidence** — does a fixed-seed exercise show each commitment opened, changed, closed and reconciled, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether each lifecycle path is wired and its close/cancel semantics are safe. Specifically verify:

- `src/farmbench/tools/registry/markets.ts` — `place_limit_order`, `amend_limit_order`, `cancel_limit_order`, `buy_futures`, `deposit_futures_margin`
- `src/farmbench/tools/registry/advanced-systems.ts` — `roll_futures`, `open_negotiation`, `make_negotiation_offer`, `settle_negotiated_sale`, `withdraw_negotiation`, `get_negotiation_status`
- `src/farmbench/tools/registry/leases.ts` — `reopen_negotiation`
- `src/farmbench/tools/registry/markets-specialty.ts` — `cancel_specialty_contract`; `src/farmbench/tools/registry/quotes.ts` — `get_contract_settlement`
- `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `#settleLimitOrdersNight`
- `src/farmbench/engine/negotiation.ts#reopenNegotiationSession`, `#withdrawNegotiationSession`, `#negotiationAgreedPriceCents`
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
- Confirm every close/cancel path is idempotent and releases any inventory/cash reservation.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the lifecycle of orders, futures positions, negotiations and contracts. Do not audit underlying market price formation beyond what the lifecycle consumes. Do not weaken a fee, default or reservation guard; report the gap instead. Expected rejections (already filled, expired, not found) are successful outcomes; a stale obligation or double post is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/order-and-negotiation-lifecycle/` under `prompt_results/`. Within it create markdown documents mapping each stage of the lifecycle loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed order/negotiation exercise showing the observed result.
