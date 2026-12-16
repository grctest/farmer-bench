# Prompt: The dairy-cull and replacement farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a herd-turnover manager** whose edge is the replacement ladder — culling on value, rearing or buying replacements, and keeping every stall filled with a productive milker. The purpose is to find out whether this narrower turnover tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Genetics and breeding; Movement, processing, and reportables; Housing and grazing.
- `lat.md/livestock.md` — Herds; Dairy and processing; Detail levels.
- `lat.md/enterprise-economics.md` — Chains and sale paths.
- `lat.md/events-markets.md` — Market report rhythm.
- `lat.md/finance.md` — Ledger; Credit and debt.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current purchase, cull, processing, auction, and sale owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-turned herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fully-stocked herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent culls on value signals, sources replacements without inventing performance, respects housing caps and arrival standstills, and routes culls to the best-paying outlet. It does not select matings, score welfare, or process dairy — turnover is the whole edge, and unlike the breeding farmer it tests the buy-cull-replace loop rather than genetic gain.

Record the exact seed, ruleset, opening scenario, livestock-detail level, and 365-day horizon for every run or artifact; distinguish `herd` detail from `cohort`/`individual` detail where relevant. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_herd_status`, `get_genetics`, `get_observation`, and `get_processor_queue`: are age, production, condition, SCC, cull class/value, empty stalls, replacement due, and slot capacity visible?
2. **Cull signals** — trace state-derived cull class, weight/condition value, dry-off timing, SCC, and lateness; verify caller labels can only worsen, never upgrade, the quote.
3. **Replacement sourcing** — trace `buy_livestock` and reared replacements through honest age/weight/performance baselines, housing/species caps, cash, genetics records, and productive head.
4. **Arrival discipline** — trace purchase movements, six-day arrival standstill, quarantine, withdrawal, and movement-certificate prerequisites before resale or processing.
5. **Cull outlets** — compare `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing`, `process_livestock`, and `sell_product`: slot capacity, commissions, bid spreads, receivables, inventory lots, and all-outlet sale-gate parity.
6. **Rate pressure** — trace replacement-rate/target calculations and determine whether they drive real decisions or only advice; balance turnover cost against lost production and empty-stall time.
7. **Profit** — compare disciplined, overholding, overpaying, and gate-blocked turnover through milk, cull receipts, replacement cost, inventory/receivables, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify species/head/weight/slot arguments, registry action metadata, prerequisites, and duplicate registrations.
- Cull economics through `src/farmbench/engine/livestock-breeding.ts#cullValueCents`, `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`, `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG`, `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`, `src/farmbench/engine/livestock-ration.ts#cullPriceCurve`, `src/farmbench/engine/dairy-operations.ts#shouldDryOff`, and `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`; verify state-derived value, ignored caller prices, conservative caller class/lateness, and quote-to-settlement parity.
- All-outlet gate parity through `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, and `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; enumerate every live-animal, auction, processor, product-lot, and carcass outlet and verify identical standstill, quarantine, withdrawal, certificate, and deadstock rules.
- Processing and auction economics through `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule`, `src/farmbench/engine/livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION`, `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `src/farmbench/engine/livestock-processing.ts#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`, and `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; verify engine-derived fees, finite slots, pickup receivables, cash settlement, and caller economics cannot mint value.
- Replacement and housing through `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/engine/housing.ts#HOUSING_KINDS`, `src/farmbench/engine/housing.ts#HOUSING_FULL`, `src/farmbench/engine/housing.ts#checkHousingCapacity`, `src/farmbench/engine/livestock-genetics.ts#replacementRate`, and `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd`; verify species caps, assigned housing, honest purchase baselines, unique herd/genetics IDs, and whether replacement pressure has a live production caller.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#SalesCullObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`; verify cull/empty-stall/slot discovery, head/value removal, receivables, inventory, cash/ledger agreement, NAV, and repeat buy-cull-replace cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit mate selection, ration formulation, health programmes, or milk processing except where a turnover decision directly changes them. The lens is whether cull-and-replace is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/dairy-cull-replacement-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`.
Resolved since audit: Prior DC-02 'no live caller' is resolved - `replacementTargetForHerd` is called by `registry-livestock-depth.ts:719` and `foundation.ts:324`; the residual advisory concern is downgraded to Low.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: DC-01 is not reproducible at the public facade - a first dairy herd strips caller `lactating`/`lactationDay`, and the lactation premium is priced from persisted herd state via `dairyReplacementValuation`. Remaining: Low F1 - the premium prices the first dairy herd rather than the receiving herd; Medium F2 - the `DEADSTOCK_NOT_SALEABLE` rejection names `manage_livestock action:depopulate`, which usually cannot clear the block (the disposal remedy is `husbandry_task task=dispose`); Low F3 - no pre-trade quote for `cull_livestock`; Low F4 - replacement pressure is advisory only.