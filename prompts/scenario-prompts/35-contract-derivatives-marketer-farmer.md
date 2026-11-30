# Prompt: The contract and derivatives marketer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an elevator-contract marketer** whose edge is price locking — HTA, basis, and minimum-price variants, rolls and cancellations, buyer-default handling, receivables collection, and options as a pure hedge. The purpose is to find out whether this narrower marketing tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/marketing-channels.md` — Forward contracts and collections, Marketing plans, Elevator and freight.
- `lat.md/enterprise-economics.md` — Options and negotiation, Chains and sale paths; `lat.md/events-markets.md` — Markets and prices, Contracts and futures, Market report rhythm.
- `lat.md/finance.md` — Ledger, Night settlement, Credit and debt; `lat.md/community-welfare.md` — Counterparty reputation.
- `lat.md/scoring.md` — NAV and outcomes; `lat.md/invariants.md` — Invariant hub, Advanced systems.
- `lat.md/tool-catalog.md` — Markets and logistics, Money and risk, Observation and memory; `lat.md/tool-plumbing.md` — System tool groups; `lat.md/tool-domains.md` — Registry groups, Schema fallbacks, Result codes.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a contract marketer is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this price-locked farm and turning a profit. The agent locks price with HTA/basis/min-price variants, rolls or cancels when plans change, collects receivables, manages buyer defaults, and uses options only to hedge physical grain. It holds no co-op equity, earns no patronage, and runs no livestock — elevator contracting is the whole edge, and unlike the co-op hedging farmer it never touches co-op capital calls or member equity. Do not invoke a live model provider without explicit operator authorization.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds. Record the exact `seed`, `rulesetId`, opening scenario id, and 365-day horizon in every artifact. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_market_prices` (`*`), `manage_markets` (`M/A/E`, `calendar`/`bid`), `get_market_standing` (`*`), `get_options` (`*`), and `get_profit_levers` (`*`): verify offers, pricing variants, report days, cash bids, buyer standing, contracts, positions, and margin state are visible without caller-supplied prices becoming truth.
2. **Locking price** — `sign_marketing_contract` (`M/A/E`) for forward, deferred-pay, HTA, basis, and minimum-price contracts; `price_hta` (`M/A/E`) for an open HTA. Trace buyer/crop eligibility, engine offer price, bounded basis/floor, fee bands, capacity/moisture terms, delivery slot/day, committed quantity, and duplicate contract IDs.
3. **Living with contracts** — `roll_forward_contract` and `cancel_forward_contract` (`*` at registration, still subject to dispatcher phase rules), plus `claim_force_majeure` (`*`) where evidence exists. Verify roll/cancel reprice from the engine mark, fee overrides stay inside published bands, shortfall buyback posts once, status/notices persist, and relief requires recorded evidence.
4. **Collection** — trace delivery settlement, deferred-pay receivables, buyer-default haircut/write-off or delayed collection, `appeal_contract_default` (`M/A/E`), and Night collection. Verify receivable clearing, blacklist/standing restoration, evidence requirements, unique collection IDs, and cash/NAV reconciliation.
5. **Options hedge** — `open_option`/`settle_option`/`get_options` (`*`): trace catalog contract/side/quantity/strike validation, premium, short margin, engine-marked intrinsic/time value, exercise/expiry, margin release, and Night mark/margin calls. Verify caller underlying price or exercise flags are ignored, positions cannot be settled twice, and the advertised physical-grain hedge constraint is enforced rather than merely assumed from persona intent.
6. **Plans and forecasts** — `record_marketing_plan`/`get_marketing_plan`/`submit_forecast`/`get_forecast_calibration` (`*`) and `manage_markets action=enable` (`M/A/E`): trace plan coherence, dated forecast submissions, replayed market-close scoring, and one-time report-day Night effects. Forecasts must not alter farm physics or silently become prices.
7. **Profit** — determine whether the recorded 365-day year rewards locked prices and punishes shortfalls, defaults, rolls, cancellations, and adverse hedges through real postings. Separate technical support from persona economics, repeat a second contract/option cycle, and verify terminal ledger, receivables, margin, both NAV bases, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, and `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Contract pricing and settlement: `src/farmbench/engine/markets.ts#ForwardMarketingContract`, `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents`, `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS`, and `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`; trace basis/floor/fee clamps, delivery quality, shortfall, receivables, and one-time ledger entries.
- Roll, cancel, default, and appeal: `src/farmbench/engine/marketing-contracts.ts#DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome`, `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome`, `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey`, `src/farmbench/engine/marketing-contracts.ts#clearBuyerDefaultMarkers`, and `src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied`; verify fee overrides, shortfall units, default recovery, blacklist state, and restoration cannot mint cash.
- Options and negotiation: `src/farmbench/engine/options.ts#openOptionPosition`, `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit`, `src/farmbench/engine/options.ts#optionMarginCents`, `src/farmbench/engine/options.ts#optionIntrinsicValueCents`, `src/farmbench/engine/options.ts#optionTimeValueCents`, `src/farmbench/engine/options.ts#shouldExerciseOption`, `src/farmbench/engine/options.ts#settleOptionPosition`, `src/farmbench/engine/negotiation.ts#createNegotiationSession`, and `src/farmbench/engine/negotiation.ts#submitNegotiationOffer`; prove engine-marked economics and state-valid positions.
- Night market and margin: `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `src/farmbench/engine/market-system.ts#markOptionsToMarket`, `src/farmbench/engine/market-system.ts#postOptionMarginCalls`, `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`, and `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`; trace margin release, P&L, adverse-liability obligations, forced liquidation, and report-day ordering.
- Plans, forecasts, and sale parity: `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord`, `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan`, `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, and `src/farmbench/engine/lender.ts#lienSaleGuard`; compare contract, spot, elevator, specialty, and direct gates for inventory, quality, delivery, and caller pricing.
- Observation and durability: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify unique contract/position/collection IDs, integer units/cents, receivable/margin liabilities, and snapshots across ticks and years.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit co-op membership and patronage, crop production depth, or processing except where a marketing decision directly changes them. The lens is whether elevator contracting and hedging are live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/contract-derivatives-marketer-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/options.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/markets.ts`.
Resolved since audit: V35-01 - the repeated-settlement money-mint is closed; margin deposits settle once.
Still open (Medium): V35-02 - hedge constraints are not enforced at settlement.
