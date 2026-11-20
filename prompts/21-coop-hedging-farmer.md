# Prompt: The co-op and price-hedging farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a farmer whose edge is price risk management and collective marketing** — co-op membership (patronage, equity, capital calls), forward contracts, options, futures, negotiation, buyer reputation, and market-report timing. The purpose is to find out whether this narrower market-institution tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md` — Cooperatives, Counterparty reputation, Community standing.
- `lat.md/marketing-channels.md` — Forward contracts and collections, Marketing plans, Direct/specialty channels.
- `lat.md/enterprise-economics.md` — Options and negotiation, Chains and sale paths.
- `lat.md/events-markets.md` — Contracts and futures, Market report rhythm, supply shocks/competitors.
- `lat.md/finance.md` — Ledger, receivables, obligations; `lat.md/tool-catalog.md` — finance/markets/advanced-systems tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a co-op/hedging operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm profitably through marketing rather than production optimization. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent joins a co-op, tracks equity/capital calls, signs forward contracts, prices HTA, opens/closes options and futures positions, negotiates with counterparties, uses market-report timing and forecasts, and protects reputation by honoring deliveries. It does not build new enterprises or deep machinery/labor hierarchies.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets calendar`/`bid`, `get_profit_levers`, forecast/market-report notices.
2. **Co-op** — `join_coop`, patronage cash split, `coopEquityValueCents`, `coop_capital_call`, `leave_coop`, failure write-down; do equity and calls appear in NAV/payables?
3. **Forward contracts** — `sign_marketing_contract`, `price_hta`, `FORWARD_PREMIUM_BPS`, shortfall penalty, min-price fee, roll/cancel, `settleDueCollections` and buyer-default haircut.
4. **Options/futures** — `open_option`, `settle_option`, `buy_futures`, `close_position`, initial/maintenance margin, intrinsic/time value, exercise decision.
5. **Negotiation** — `open_negotiation`, `make_negotiation_offer`, seeded reservation price, counter rounds, agreed price, `get_negotiation_status`.
6. **Reputation** — `recordSaleReputation`, `recordDefaultReputation`, price/terms multipliers for each counterparty.
7. **Profit** — do contract collections, option margins, and patronage actually post to cash/NAV on a fixed seed, or are they notice-only dead ends?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/coop.ts` (`PATRONAGE_CASH_PCT`, `coopEquityValueCents`, `capitalCallCents`), `src/farmbench/engine/coop-system.ts` (`settleDueCoopCapitalCalls`, `writeDownCoopFailure`), `src/farmbench/tools/registry/finance.ts` (`join_coop`, `coop_capital_call`, `leave_coop`, `get_coop_equity`).
- `src/farmbench/engine/marketing-contracts.ts` (`FORWARD_PREMIUM_BPS`, `forwardOfferPriceCents`, `settleDueCollections`, `BUYER_DEFAULT_HAIRCUT_PCT`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`, `MIN_PRICE_FEE_BPS`, `contractRollOutcome`, `contractCancelOutcome`, `buyerDefaultKey`), `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`.
- `src/farmbench/engine/options.ts` (`optionPremiumCentsPerUnit`, `optionIntrinsicValueCents`, `optionTimeValueCents`, `shouldExerciseOption`, `settleOptionPosition`), `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`, `src/farmbench/tools/registry/markets.ts` (`buy_futures`, `close_position`, `sign_marketing_contract`, `place_limit_order`, `price_hta`).
- `src/farmbench/engine/negotiation.ts` (`createNegotiationSession`, `submitNegotiationOffer`, `negotiationAgreedPriceCents`, `seededReservationPriceCents`, `counterQuoteForRound`), `src/farmbench/tools/registry/advanced-systems.ts` (`open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `open_option`, `settle_option`, `get_options`) — note the duplicate registrations in that file and check for shadowing.
- `src/farmbench/engine/reputation.ts` (`reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordSaleReputation`, `recordDefaultReputation`), `src/farmbench/engine/market-rhythm.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit production agronomy or animal husbandry beyond producing a sellable lot; the lens is marketing institutions and price risk. Household and succession tools stay out of scope.

## 6. Deliverables

Create a new folder named `agent-readiness/coop-hedging-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
