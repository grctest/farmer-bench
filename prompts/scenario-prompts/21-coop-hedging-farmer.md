# Prompt: The co-op and price-hedging farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a farmer whose edge is price risk management and collective marketing** — co-op membership (patronage, equity, capital calls), forward contracts, options, futures, negotiation, buyer reputation, and market-report timing. The purpose is to find out whether this narrower market-institution tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/community-welfare.md` — Cooperatives; Counterparty reputation; Community standing.
- `lat.md/marketing-channels.md` — Forward contracts and collections; Marketing plans; Direct channels.
- `lat.md/enterprise-economics.md` — Options and negotiation; Chains and sale paths; Upkeep, insurance, and lending.
- `lat.md/events-markets.md` — Contracts and futures; Market report rhythm; Supply shocks and competitors.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — margin, receivables, patronage, obligations, and NAV.
- `lat.md/catalog-domains.md` — negotiation and options catalogs.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md` — contracts, positions, co-op equity, and reputation records.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — current finance/markets/advanced-system ownership and remediation leads.
- `lat.md/season-workflows.md` — horizon and settlement comparability.

Understand which positions settle manually, which settle in the market/Night pass, and how reputation changes price without becoming a separate asset.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm profitably through marketing rather than production optimization. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent joins a co-op, tracks equity/capital calls, signs forward contracts, prices HTA, opens/closes options and futures positions, negotiates with counterparties, uses market-report timing and forecasts, and protects reputation by honoring deliveries. It does not build new enterprises or deep machinery/labor hierarchies.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset, opening scenario, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — `get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets action=calendar|bid`, `get_options`, `get_negotiation_status`, and `get_profit_levers`; verify actual actions, contract catalogs, report days, and current positions.
2. **Co-op** — `join_coop`, `coop_capital_call` or `schedule_coop_capital_call`, `record_coop_failure`, and `leave_coop`; verify membership shares, cash/equity postings, payable scheduling, Night settlement, patronage split, failure write-down, and NAV haircut.
3. **Forward contracts** — `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, and `claim_force_majeure`; verify engine-priced terms, delivery slots, inventory/unit requirements, fees, shortfall penalties, default haircuts, receivables, and live `settleDueForwardContracts` callers.
4. **Options and futures** — `open_option`, `settle_option`, `buy_futures`, and `close_position`; verify catalog premiums/strikes, margin, engine marks, exercise/expiry, forced Night liquidation, and balanced cash/NAV settlement.
5. **Negotiation and sale** — `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, and `settle_negotiated_sale`; verify hidden seeded reservation, bounded rounds/expiry, engine-mark price bands, accepted-lot consumption, and caller-price rejection.
6. **Reputation and collections** — trace completed sales/defaults into `recordSaleReputation`/`recordDefaultReputation`, price/terms multipliers, scheduled collections, appeals, and `get_reputation`; verify reputation affects live settlement rather than only a readout.
7. **Profit and repeatability** — reconcile patronage, contract receipts, hedge P&L, margins, fees, and liabilities in both NAV bases; repeat a contract/position cycle and test default, shortfall, expiry, and insufficient-cash recovery through day 365.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, and `src/farmbench/tools/registry.ts#TOOL_REGISTRY` — verify exact registrations, phases, schemas, and that negotiation/options are not shadowed by duplicate entries.
- `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT`, `src/farmbench/engine/coop.ts#coopEquityValueCents`, `src/farmbench/engine/coop.ts#capitalCallCents`, `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls`, `src/farmbench/engine/coop-system.ts#writeDownCoopFailure`, and `src/farmbench/engine/finance/transfers-night.ts#patronageNight` — trace cash/equity/liability postings and once-per-year behavior.
- `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS`, `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT`, and `src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` — verify engine-set prices, delivery/unit matching, shortfall buybacks, defaults, and collections.
- `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit`, `src/farmbench/engine/options.ts#optionIntrinsicValueCents`, `src/farmbench/engine/options.ts#optionTimeValueCents`, `src/farmbench/engine/options.ts#shouldExerciseOption`, `src/farmbench/engine/options.ts#settleOptionPosition`, `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`, and `src/farmbench/engine/market-system.ts#futuresSettlementEntries` — check live marks, margin calls, exercise, expiry, and losses beyond margin.
- `src/farmbench/engine/negotiation.ts#createNegotiationSession`, `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`, `src/farmbench/engine/negotiation.ts#counterQuoteForRound`, `src/farmbench/engine/negotiation.ts#submitNegotiationOffer`, and `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` — prove caller economics cannot replace the engine mark or hidden reservation.
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `src/farmbench/engine/reputation.ts#reputationTermsMultiplier`, `src/farmbench/engine/reputation.ts#recordSaleReputation`, and `src/farmbench/engine/reputation.ts#recordDefaultReputation` — trace accepted-sale inventory/cash and reputation into later prices/terms.
- `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — identify live Night callers, margin/receivable/co-op NAV buckets, and position observations.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — check duplicate IDs, integer quantities, caller-trusted economics, schema aliases, rollback, and tick/year persistence.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit production agronomy or animal husbandry beyond producing a sellable lot; the lens is marketing institutions and price risk. Household and succession tools stay out of scope.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/coop-hedging-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/markets.ts`.
Resolved since audit: F21-01 (roll fee override) and F21-02 (cancellation fee override) are fixed - both flow to catalog-derived outcomes with out-of-band overrides flagged as `ignoredFeeOverride`.
Still open (Low): F21-03 - `settle_negotiated_sale` can take sale quantity from an accepted offer lacking a persisted quantity.
