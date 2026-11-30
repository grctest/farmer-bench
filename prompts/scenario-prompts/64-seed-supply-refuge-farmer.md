# Prompt: The seed-supply and refuge farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a seed buyer** whose edge is supply — ordering the right seed with deposits and refuge compliance, surviving supplier shocks and strikes within stock caps, and never breaching trait stewardship. The purpose is to find out whether this narrower input-procurement tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Inputs and upkeep.
- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation.
- `lat.md/events-markets.md` — Supply shocks and competitors.
- `lat.md/enterprise-economics.md` — Varieties and soil grading.
- `lat.md/catalog-domains.md` — Operations catalogs.
- `lat.md/finance.md` — Ledger and Obligations, tax, and bankruptcy.
- `lat.md/scheduler.md` — Work orders, Capacity, and Carry-over and resume.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current input, planting, and work-order owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-supplied planting is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-short farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent orders seed early with deposits, passes refuge checks, holds buffer stock within caps, and reroutes around shocks and strikes. It does not choose varieties for agronomic fit, trade grain, or run livestock — supply security is the whole edge, and unlike the variety farmer it tests procurement rather than genetics.

Record the exact seed, ruleset, opening scenario, and 365-day horizon for every run or artifact; do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_input_market`, `get_observation`, and inventory reads: are stock, quotes, supplier tiers, pending deliveries, ETAs, shocks, and seed shortages visible before planting?
2. **Ordering** — trace `order_input` and `cancel_input_order`: product/item and quantity aliases, supplier and variety selection, delivery timing, full prepaid total, seed deposit/restocking share, partial fills, and refunds.
3. **Refuge** — trace order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side refuge gate; verify persisted evidence, required share, shortfall codes, and recovery.
4. **Shocks** — trace supplier price shocks, strikes, rationing, alternate-supplier or substitute behavior, revised ETAs, and retry without duplicate orders.
5. **Caps** — verify category stock caps, positive safe-integer quantities, on-hand plus incoming inventory, and honest buffer/hoarding limits.
6. **Stewardship** — trace `savedSeed`, `traitLicensed`, `germTested`, named seed lots, `relicense_seed`, planting refusal/fine, and stewardship audit settlement.
7. **Profit** — compare early, late, short, cancelled, and compliant orders through planting completion, harvest, crop sale gates, prepaid/inventory value, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` and `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify `product`/`item`, `quantity`/`qty`, supplier, variety, delivery, refuge, and seed-lot arguments against the exported schema.
- `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`, `src/farmbench/engine/input-market.ts#supplierOrderFill`, `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS`, `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY`, `src/farmbench/engine/input-market.ts#SUPPLIER_STRIKE_PROBABILITY`, `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck`, `src/farmbench/engine/input-market.ts#placeInputOrder`, and `src/farmbench/engine/input-market.ts#deliverDueInputOrders`; verify prices and fills are not caller-forged, including any caller-supplied supplier stock position.
- Shock integration through `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem`, `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`, `src/farmbench/engine/supply-shocks.ts#activeRationingShock`, and `src/farmbench/engine/systems.ts#createStandardSystems`; verify shocks are enabled by the recorded run configuration and actually reach quotes and orders.
- Refuge and stewardship through `src/farmbench/engine/input-market.ts#refugeOrderGate`, `src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT`, `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet`, `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`, `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine`, and `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`; verify order-time checks and planting/settlement gates agree.
- Planting reach through `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`, `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`, `src/farmbench/engine/input-market.ts#inputMarketObservation`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, and `src/farmbench/engine/scheduler/index.ts#runScheduler`; verify one-time seed consumption, shortage recovery, and no proposed-order charge without execution.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify prepaid/inventory value, unique order and lot IDs, safe-integer quantities, cash/ledger agreement, and repeat ordering across a year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit variety agronomics, fertility rates, fuel purchasing, or marketing except where a seed-supply decision directly changes them. The lens is whether seed procurement is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/seed-supply-refuge-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/agronomy.ts`.
Resolved since audit: M-64-1 is now resolved post-audit: `catalogSystemOptions` creates the shock system under `realism_v1` or a positive `runConfig.shockFrequencyMultiplier`; SS-01 (seed inventory consumed once at work-order binding) and SS-04 (`supplierOrderFill` engine-derived) also hold.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) M-64-2 - no programme document carries a `refuge` list, so `programmeRequiresRefuge`/`refugeOrderGate` can never activate; M-64-3 planting-side check is unreachable.