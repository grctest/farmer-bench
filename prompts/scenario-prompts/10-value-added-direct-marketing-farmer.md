# Prompt: The value-added processing + direct-marketing farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a value-added/direct-market farmer**. This agent grows or buys raw lots, runs wash/pack/cooling/grading and processing lines (cheese, butter, canning, freezing, curing), manages shelf life, and sells finished goods through direct/CSA/food-hub and specialty channels. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crop-operations.md` — Hauling and storage; Quality grading; Valuation and moisture; Specialty post-harvest and protected cultivation; Value-added processing; Harvest logistics.
- `lat.md/marketing-channels.md` — Specialty contracts; Direct channels; Forward contracts and collections; Elevator and freight.
- `lat.md/enterprise-economics.md` — Chains and sale paths; `lat.md/events-markets.md` — Markets and prices; Contracts and futures; Market report rhythm.
- `lat.md/compliance-trade.md` — Food safety; Chain audit and verification; Records and logbooks; Specialty contracts and identity preservation; Application label checks.
- `lat.md/livestock-systems.md` — Movement, processing, and reportables; `lat.md/finance.md` — Ledger; Night settlement; `lat.md/finance-night.md` — Lifecycle and structure wear; Tax and obligations.
- `lat.md/tool-catalog.md` — Crop and animal expansion; Markets and logistics; Info, compliance, and systems; `lat.md/tool-plumbing.md` — Livestock sales and processing; System tool groups; `lat.md/tool-domains.md` — Registry groups; Schema fallbacks; Argument normalization.
- `lat.md/agent-readiness.md` (absent from this checkout) — V4 scenario sweep (current implemented state); `lat.md/remediation-state.md` (absent from this checkout) — Agent-readiness v4 remediation sweep; `lat.md/code-quality-improvements.md` (absent from this checkout) — Error handling and trust boundaries; Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a value-added/direct enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this post-harvest business and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent buys/builds postharvest and processing lines, processes raw lots into graded finished goods within daily capacity, watches shelf life, books direct/CSA/food-hub sales and specialty contracts, handles cleanout/refuge/identity-preservation requirements, and collects receivables. It does not run a broad-acre grain elevator business, livestock herds beyond an in-scope raw milk/meat supplier, or land expansion.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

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

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, and `get_upcoming_obligations`; can the agent see raw/finished lots, line ids, daily capacity, shelf life, spoilage, engine-controlled finished-good prices, obligations, and enabling tools?
2. **Raw supply** — grow/harvest raw crop lots or use an in-scope `manage_livestock` `collect` with `unit:kg` for accepted raw milk/meat; `store_grain`/`manage_storage` where relevant. Prove the actual public supply path, lot identity, grade, units, provenance, and withdrawal state rather than assuming arbitrary raw lots can be bought.
3. **Capital** — `build_postharvest_line` and `build_processing_line`; trace catalog kind validation, capital postings, NAV-bearing structures, daily capacity, unique line ids, condition/resale value, and cash prerequisites.
4. **Processing** — `process_harvest_lot` and `process_value_added_batch`; verify source-lot consumption, yield ratio, integer kg quantities, labor/energy charges, per-line/day capacity, bounded batches, positive-quantity graded `processed_*` lots, chain-audit evidence, and rejection rollback.
5. **Shelf life** — `advanceProcessingNight` through the shared owner-only Night pass, dated shelf life, one-time expiry haircut, storage conditions, and `get_value_added_status`; verify spoiled goods remain observable and cannot bypass sale gates or be haircut twice.
6. **Marketing** — `sell_direct` and `sell_product` for `processed_*` lots, `sign_marketing_contract`/`place_limit_order` where applicable, and `sign_specialty_contract`/`file_specialty_document`/`record_isolation`/`sample_lot`/`settle_specialty_contract`; trace standing/capacity, certification, cleanout/refuge/IP, delivery windows, caller-price rejection, and `settleDueCollections`. Do not confuse `send_to_processing`, which is a livestock-carcass receivable path, with finished-good sales.
7. **Profit** — identify every public outlet that can sell a finished-good lot, reconcile raw cost, capital, labor/energy, spoilage, channel friction, receivables, inventory, and NAV over a fixed-seed 365-day year; repeat a second batch/sale cycle, verify traceability/withdrawal gates and invariants, and do not claim payback without evidence.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `src/farmbench/engine/value-added-processing.ts#buildProcessingLine`, `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`, and `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` — prove line/batch schemas, raw input aliases, kg/lb conversion, provenance, capacity, one-time Night spoilage, and live caller wiring on owner-only farms.
- `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, and `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` — trace wash/pack/cool/grade capital, source-lot draw, trim loss, positive output quantity, daily counters, and rejection without zeroing or duplicating inventory.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, and `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` — compare `sell_product`, `sell_direct`, and specialty settlement for accepted `processed_*` lots; verify caller prices are ignored, all outlets enforce lineage/withdrawal/spoilage, and cash or receivables post once.
- `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete`, `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet`, and `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` — trace contract terms, shortfall/default recovery, direct labor/capacity/standing, IP evidence, and collection timing without caller-forged premiums or fees.
- `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock`, `src/farmbench/engine/food-safety.ts#traceabilityComplete`, `src/farmbench/engine/chain-audit.ts#recordChainAudit`, `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — verify source-herd withdrawal inheritance, bounded batch/line ids, actionable shelf-life alerts, balanced transformation/sale postings, and NAV durability after Night and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit greenhouse climate, imagery, precision trials, or land auctions except where they supply raw product. Employee management is in scope only as a labor-cost input to processing.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/value-added-direct-marketing-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`.
Changed files: `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/engine/market-sale-paths.ts`.
Resolved since audit: `record_isolation` has a live writer in `markets-specialty.ts`; shelf-life write-down posts a cash-neutral losses/inventory entry in `advanceProcessingNight`; F10-01 - `finishedGoodSaleGate` now returns `EXPIRED_PRODUCT` for a spoiled batch or an expired shelf life and is called by every finished-good outlet (the `DUPLICATE_BATCH` code no longer exists; the active-batch cap and monotonic `VAL-BATCH` sequence provide uniqueness).
Still open: no High finding re-confirmed in current source; finished-good outlets still depend on lineage/withdrawal checks inside the same gate, so re-check any new outlet for parity.
