# Prompt: The forward HTA min-price farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: four contract variants settle at locked, spot, spread or floor price with moisture gates and shortfall buybacks**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — forward offers, HTA/basis/min-price variants and collections.
- `lat.md/events-markets.md` — contracts and futures, price discovery and delivery.
- `lat.md/finance.md` — ledger postings for contract settlement, fees and shortfall payables.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a four-variant forward sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this price-locked farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent signs one of each contract variant, watches the pricing type chosen, delivers conforming and moisture-failing grain, and verifies the cash, receivable or shortfall buyback that results. It tries a caller-supplied price and expects rejection. It does not trade options, hold co-op equity or run livestock. The audit is not about whether the farm is broadly profitable; it is about whether contract-variant settlement is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and market reads expose forward offers, all four variants and their fee bands?
2. **Signing** — does `signForwardContract` accept each variant and mutate contract state through the dispatcher?
3. **Fees** — are `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` actually charged rather than displayed?
4. **Variant pricing** — do `priceHtaContract` and `contractPricingType` drive locked, spot, spread and floor outcomes?
5. **Moisture gates** — does a moisture-failing delivery get rejected or repriced at the gate?
6. **Settlement** — does `settleDueForwardContracts` post real cash or a receivable for each variant?
7. **Shortfall** — is `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` applied as a real buyback on undelivered quantity?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `priceHtaContract` and the premium/fee constants may be advisory quote helpers while `settleDueForwardContracts` prices from a different formula, so variant and fee differences never land in cash. Specifically verify:

- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` — is it exposed and does it persist each variant?
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` — find its live callers and the price it actually posts.
- `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` — is this helper on the settlement path for HTA contracts?
- `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS` — is the premium charged at signing or settlement?
- `src/farmbench/engine/marketing-contracts.ts#MIN_PRICE_FEE_BPS` — does the floor-price fee reduce realized cash?
- `src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` — is the buyback posted to a payable?
- `src/farmbench/engine/markets.ts#contractPricingType` — does the resolved type match the signed variant?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit options, negotiation or co-op capital except where a forward sale directly changes them. The lens is whether the four-variant forward contract is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
