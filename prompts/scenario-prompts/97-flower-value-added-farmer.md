# Prompt: The flower value-added farmer (bouquets, wreaths, dried stems)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a postharvest/value-added flower farmer** who turns cut stems into bouquets, wreaths, and dried-flower products through value-added lines, managing shelf life, packaging, value-added sales, and spoilage rather than selling raw bunches. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/flowers.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/lat.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crop-operations.md` — Quality grading; Hauling and storage; Specialty post-harvest; Value-added processing.
- `lat.md/marketing-channels.md` — Direct channels; Specialty contracts; `lat.md/enterprise-economics.md` — Chains and sale paths.
- `lat.md/compliance-trade.md` — Food safety; Chain audit and verification; Records and logbooks.
- `lat.md/crops.md` — Yield and harvest; the `flowering` stage as a raw-input source.
- `lat.md/flowers.md` — Flower enterprise contract; bunch units, grade ladder, cold chain, and florist settlement.
- `lat.md/finance.md` and `lat.md/finance-night.md` — Ledger; Night settlement and spoilage haircuts.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/scoring.md` — line ownership, lot invariants, and NAV.
- `lat.md/flowers.md`, `lat.md/validity.md` — current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a flower value-added enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this flower value-added business and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent harvests cut stems as raw lots, builds postharvest and processing lines, batches stems into bouquets and wreaths, dries stems into shelf-stable products, tracks dated shelf life and one-time spoilage, packages and sells finished goods through direct/specialty outlets, and reconciles lineage and withdrawal state. It does not run a food processing factory for cheese/canning, a grain elevator, or livestock for sale. Its edge is extending stem value and shelf life, so the audit must show that raw lots are consumed once, finished lots are minted with positive quantity, and spoilage cannot be bypassed at any outlet.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset id, opening scenario/state and active domains, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Report technical support and economic viability separately.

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

1. **Orientation** — `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, and `get_upcoming_obligations`; can the agent see raw/finished lots, line ids, daily capacity, shelf life, spoilage, prices, and the next enabling tool?
2. **Raw stem supply** — `harvest_field` and `process_harvest_lot`; verify the actual public supply path for a stem raw lot, its grade, units, provenance, and one-time consumption. Confirm the `flower` raw-input group (`cut_flowers`, `sunflower_flowers`) is accepted, and record any gap as a finding.
3. **Capital lines** — `build_postharvest_line` and `build_processing_line`; trace `POSTHARVEST_LINES`, `PROCESSING_LINES`, catalog kind validation, capital postings, NAV-bearing structures, unique line ids, daily capacity, and cash prerequisites.
4. **Bouquet/wreath/dry batching** — `process_value_added_batch` with `rawInputProductId`, yield ratio, integer kg quantities, labor/energy charges, per-line/day capacity, bounded batch count, and positive-quantity `processed_*` lots; verify rejection rollback. Confirm the `bouquet`, `wreath` and `dried_flowers` lines mint `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` lots, and record any gap as a finding.
5. **Shelf life and packaging** — `advanceProcessingNight` through the owner-only Night pass, `SHELF_LIFE_SPOILAGE_SHARE`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, and `get_value_added_status`; verify dated shelf life, one-time expiry haircut, and that packaging has a live state effect rather than a label. Record the missing packaging state as a finding.
6. **Value-added sales** — `sell_direct` and `sell_product` for `processed_*` lots, with `finishedGoodSaleGate`, `finishedGoodPriceCentsPerKg`, `traceabilityComplete`, and `finishedGoodSaleBlock`; verify all outlets reject spoiled or untraceable goods and ignore caller prices.
7. **Spoilage and lineage** — `record_chain_audit`, `sample_lot`, and `get_lot_provenance`; verify finished-good lineage reaches a raw stem lot, spoilage is observable, and a spoiled batch cannot be re-sold or haircut twice.
8. **Profit and repeatability** — reconcile raw stems, line capital, labor/energy, spoilage, packaging, and value-added revenue into cash, receivables, inventory, and NAV; repeat a second batch/sale cycle and a year boundary, keeping technical support separate from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Value-added lines now include `bouquet`, `wreath` and `dried_flowers` fed by `flower` raw inputs, though packaging state is engine-side only and the product catalog still has no `processed_*` rows. **Do not cite invented symbols** such as `bouquetBatch`, `wreathLine`, `driedStemLot`, `flowerPackagingState`, or `floristFinishedGood`. Cite only the nearest-owner symbols below, and record every remaining missing flower value-added piece - packaging state, shelf-life rule, sale gate, and NAV line - as a **finding** with the exact file/symbol where it belongs. A generic `processed_*` path that cannot name a flower product is evidence of absence, not proof of a bouquet loop.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Raw supply and postharvest through `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/postharvest.ts#lotQuantityKg`, `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `src/farmbench/engine/postharvest.ts#advancePostharvestNight`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, and `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- Processing lines and batches through `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `src/farmbench/engine/value-added-processing.ts#buildProcessingLine`, `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `src/farmbench/engine/value-added-processing.ts#rawInputProductId`, `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg`, `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_BATCHES`, `src/farmbench/engine/value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, and `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`.
- Shelf life and spoilage through `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE`, `src/farmbench/engine/value-added-processing.ts#GRADED_LOT_ID_SUFFIX`, `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`, and `src/farmbench/engine/observe-alerts.ts#postharvestAlerts`.
- Sale and traceability through `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`, `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock`, `src/farmbench/engine/food-safety.ts#traceabilityComplete`, and `src/farmbench/engine/chain-audit.ts#recordChainAudit`.
- Observation and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`, `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`, and `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cheese/butter/canning/freezing/curing recipes, grain storage, or herd withdrawal except as a generic owner of the line/food-safety code a flower line would share. Employee management is in scope only as a processing labor-cost input. The lens is whether a stem-to-finished-good flower value-added chain is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/flower-value-added-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`.
Changed files: `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/tools/registry/value-added-processing.ts`.
Resolved since audit: VA-05 resolved - `getLotProvenance` resolves `processedFromLotId` to the raw `bunch` lot with `sourceLotId`/`traceabilityLotId`; AUD-03 `buyerStandingBlock` before pricing.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) VA-06 - `PROCESSING_LINES` prices are in-code with no catalog `processed_*` rows; VA-04 half-resolved (packaging engine-only, tool passes four args); AUD-02 no flower heat branch.