# Prompt: The aquaculture / fish-pond farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a fish-farmer** running a bounded pond cycle — build, stock, harvest, and sell fish — with no other farm enterprise except what the pond needs. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. The docs describe this as a bounded, provisional-price cycle, so it is a high-value test of whether a self-contained enterprise is actually usable by an agent.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Routine procedures, especially the bounded aquaculture cycle.
- `lat.md/land-water.md` — Parcels and ownership; Farm utilities and power.
- `lat.md/enterprise-economics.md` — Diversified enterprises and provisional economics.
- `lat.md/catalog.md` and `lat.md/catalog-domains.md` — catalog bundle, provisional register, and product/finance domains.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — capital postings, Night settlement, structures, inventory, and terminal NAV.
- `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — sale paths, provisional fish price, and market state.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md` — aquaculture activation, optional state, and expansion validation.
- `lat.md/scheduler.md` — harvest work-order creation, activation, capacity, and completion.
- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — current crop/animal expansion ownership.
- `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current reachability and validation leads.

Understand the four-phase/365-day clock, Night progression, public tool surface, and provisional price status before deciding whether a pond can be built and settled from a cold start.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this pond and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds a pond, stocks fingerlings, cares for it through the growth window, books and completes harvest work, and sells fish at the published provisional price. It does not run livestock herds, crops, bees, or processing lines.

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

1. **Orientation** — `get_fish_pond_status`, `get_observation`, `get_profit_levers`, and `get_enterprise_status`. Determine whether pond tools and the aquaculture domain are discoverable before construction; do not treat the generic enterprise status as a pond catalogue if it omits pond rows.
2. **Build** — `build_fish_pond fieldId=... acres=...`; verify owned/unoccupied field requirements, capital and structure postings, unique pond/structure IDs, NAV, and the exact enabling-tool response. Check that the advertised owned-field condition matches the handler rather than assuming a lease qualifies.
3. **Stocking and care** — `stock_fish_pond` and `manage_fish_pond`; verify positive integer fingerlings, per-acre cap, fingerling/feed cost, one-time stocking, health/care records, water state, and recovery from insufficient cash or an invalid pond.
4. **Growth window** — trace `advance_aquaculture_night` through the canonical tick system, not merely its night-phase registry entry. Verify 120-day growth, mortality/survival, health, season notices, year-boundary arithmetic, and whether any agent action is required to keep the cycle viable.
5. **Harvest** — `harvest_fish_pond`; verify automatic work-order creation, the real `harvest` operation, field/capacity binding, activation or completion path, crew requirement, maturity gate, surviving-fish quantity, grade, and unique lot ID. Compare the rejection's named enabling tool with registered tools.
6. **Sale** — `sell_fish`; verify lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash/ledger synchronization, and whether the requested `lotId` is actually honored. Do not substitute `sell_spot` or `sell_product` unless the registry and handlers prove they support fish.
7. **Profit and repeatability** — reconcile pond capital, stocking, care, harvest, and sale postings; include the structure and fish lot in both NAV bases; test restocking after harvest and a second bounded cycle through day 365. Separate technical support from provisional-price economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — verify exactly one registration, actual phases (`M/A/E`, `N`, or `*`), required arguments, aliases, and provider visibility for all seven pond tools.
- `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `src/farmbench/engine/animal-enterprises.ts#stockFishPond`, `src/farmbench/engine/animal-enterprises.ts#careForFishPond`, and `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` — check field eligibility, costs, capacity, state transitions, and rejection recovery against the tool descriptions.
- `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`, `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/systems.ts#standardSystemNames`, `src/farmbench/engine/tick.ts#runTick`, and `src/farmbench/runner/dispatcher.ts#createSession` — prove which caller actually advances ponds and whether the separate night tool can double-advance a live session.
- `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`, `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`, `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` — verify harvest orders are accepted by the scheduler and cannot be completed without the intended work/capacity path.
- `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/animal-enterprises.ts#fishGrade` — check lot selection, caller `lotId` use, quantity/value proration, provisional grade pricing, and exactly-once cash.
- `src/farmbench/engine/active-domains.ts#activeDomains`, `src/farmbench/engine/active-domains.ts#domainCapabilityMap`, `src/farmbench/engine/state/types.ts#ExtendedSystemsState`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — verify activation from pond presence, optional-seam persistence, and structural validation after every mutation/tick.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts#buildObservationTail`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, and `src/farmbench/engine/state/nav.ts#detailedNavSync` — prove pond status, notices, structures, inventory, and both NAV bases are observable and reconciled.
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, `src/farmbench/catalog/data/products/livestock.json`, `src/farmbench/catalog/data/products/manifest.json`, and `src/farmbench/engine/animal-enterprises.ts#FISH_CENTS_PER_LB` — determine whether the sale price is catalog-backed, provisional, or duplicated, and whether product-sale redirects expose it consistently.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, crop, or processing depth except where a pond prerequisite depends on them.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/aquaculture-fish-pond-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`.
Changed files: `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
Resolved since audit: F14-01/02/03/05/06 are fixed and re-verified; no additional previously-open fish finding closed in this window.
Still open (Medium): F14-04 - `sell_fish` ignores the caller `lotId` and sells FIFO across fish lots, so the requested lot identity is not honored.
