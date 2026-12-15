# Prompt: The supplier-standing shock-hedger farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent manages input-supplier standing through rationing shocks, clears supplier holds and substitutes scarce inputs without inflating quantity or price**. Bulk buying (65) and fuel logistics (82) cover procurement timing, not the standing-and-credit-hold seam.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/events-markets.md#Supply shocks and competitors` — rationing and substitution.
- `lat.md/community-welfare.md#Counterparty reputation` — supplier standing.
- `lat.md/finance.md#Credit and debt` — supplier hold and clearance.
- `lat.md/machinery-labor.md#Inputs and upkeep` — input quantity authority.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — supplier quote, shock read, substitution and hold-clearing tools are provider-visible.
- **Reachable** — cash and a supplier relationship let the agent order under a shock.
- **Executed** — an order posts one expense and a bounded, rationed quantity from state.
- **Effective** — `rationedSupplyQuantity` and `supplyShockPriceMultiplier` change delivered litres or kilograms and price, not a caller quantity.
- **Observable and recoverable** — shock window, substitute and hold status are disclosed; a hold has a specific clearing tool.
- **Settled and durable** — substitution and hold effects post once and survive the tick and year boundary.
- **Repeatable and economical** — an expired shock stops taxing quotes and a cleared hold cannot be reissued by a stale filing.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Standing** — input-supplier standing is derived from persisted settlement history, not a caller claim.
2. **Shock** — `rationedSupplyQuantity` caps delivered amount and `supplyShockPriceMultiplier` prices it from active shock state.
3. **Hold** — a supplier hold blocks procurement with an enabling tool and is cleared only by the documented action.
4. **Substitution** — an alternate product restores the capped shortfall once and cannot mint extra inventory.
5. **Expiry** — a past shock no longer affects quotes and the supplier standing effect persists honestly.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`, `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`, `src/farmbench/engine/reputation.ts#getInputSupplierReputationScore` — that scarcity and standing are live.
- `src/farmbench/tools/registry/market-input-quote.ts`, `src/farmbench/tools/registry/finance-credit.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that quotes, holds and NAV agree.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/supplier-standing-shock-hedger-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/finance-system.ts`.
Resolved since audit: No prior folder; `rationedSupplyQuantity`, `supplyShockPriceMultiplier`, `withSupplierSettlementStanding`, `getInputSupplierReputationScore`, hold/clear tools and shock expiry were re-opened, standard-run shocks are now enabled via `runConfig.shockFrequencyMultiplier`, and SUP-01 is resolved: `inputMarketQuote` now applies `inputAvailability` with `supplierScore / 100` and the persisted `inputMarket.stock` cap, matching `placeInputOrder`.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: none reproduced in current source; re-check the five-stage loop rather than assuming a defect.