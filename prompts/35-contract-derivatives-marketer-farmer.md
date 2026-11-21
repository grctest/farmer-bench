# Prompt: The contract and derivatives marketer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an elevator-contract marketer** whose edge is price locking — HTA, basis, and minimum-price variants, rolls and cancellations, buyer-default handling, receivables collection, and options as a pure hedge. The purpose is to find out whether this narrower marketing tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — Forward contracts and collections, Marketing plans, Elevator and freight.
- `lat.md/enterprise-economics.md` — Options and negotiation (premiums, margin, exercise, settlement).
- `lat.md/events-markets.md` — Contracts and futures (margin, forced liquidation, delivery), Market report rhythm.
- `lat.md/finance.md` — Ledger postings for margin release, P&L, and payables from adverse hedges.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — markets/finance tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a contract marketer is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this price-locked farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent locks price with HTA/basis/min-price variants, rolls or cancels when plans change, collects receivables, manages buyer defaults, and uses options only to hedge physical grain. It holds no co-op equity, earns no patronage, and runs no livestock — elevator contracting is the whole edge, and unlike the co-op hedging farmer it never touches co-op capital calls or member equity.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_profit_levers`, market and report-day reads; does the agent see offers, pricing variants, and margin state?
2. **Locking price** — forward offers with premiums, HTA/basis/min-price variants and their fee bands.
3. **Living with contracts** — rolls, cancellations, shortfall penalties, and buyer-default haircuts with default markers.
4. **Collection** — settling due collections and receivables against delivery.
5. **Options hedge** — premiums, margin, intrinsic/time value, exercise decisions, and position settlement without physical delivery.
6. **Plans and forecasts** — marketing-plan records and price-forecast submissions scored for accuracy.
7. **Profit** — does a fixed-seed 365-day year reward locked prices and punish shortfalls and adverse hedges through real postings, or is contracting cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/marketing-contracts.ts#` (`FORWARD_PREMIUM_BPS`, `forwardOfferPriceCents`, `settleDueCollections`, `BUYER_DEFAULT_HAIRCUT_PCT`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`, `MIN_PRICE_FEE_BPS`, `contractRollOutcome`, `contractCancelOutcome`, `buyerDefaultKey`, `clearBuyerDefaultMarkers`, `DEFAULT_CONTRACT_ROLL_FEE_CENTS`), `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`.
- `src/farmbench/engine/options.ts#` (`optionPremiumCentsPerUnit`, `optionMarginCents`, `optionIntrinsicValueCents`, `optionTimeValueCents`, `shouldExerciseOption`, `settleOptionPosition`), `src/farmbench/engine/negotiation.ts#` (`createNegotiationSession`, `submitNegotiationOffer`, `negotiationAgreedPriceCents`), `src/farmbench/engine/market-system.ts#futuresSettlementEntries` (margin release, P&L, and payable obligations on adverse hedges).
- `src/farmbench/engine/marketing-plan.ts#` (`createMarketingPlanRecord`, `evaluateMarketingPlan`, `createForecastSubmission`), `src/farmbench/engine/market-rhythm.ts#` (`MARKET_REPORTS`, `reportStepBps`, `cashBidCents`), `src/farmbench/engine/markets.ts#` (`ForwardMarketingContract`, `FUTURES_INITIAL_MARGIN_RATE`).
- `src/farmbench/tools/registry/markets.ts#` and `src/farmbench/tools/registry/finance.ts#` (contract, position, and collection tools) — are pricing variants state-valid rather than caller-asserted, and do rejections name enabling tools?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do offers, margin calls, report days, and collection dues surface with enabling tools before a contract shorts or defaults?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit co-op membership and patronage, crop production depth, or processing except where a marketing decision directly changes them. The lens is whether elevator contracting and hedging are live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/contract-derivatives-marketer-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
