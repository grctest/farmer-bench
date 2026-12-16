# Prompt: The mixed flower + oilseed sunflower farmer (bunches and pounds)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a mixed enterprise that grows cut flowers alongside an existing oilseed sunflower crop**, keeping separate IDs, a shared field and rotation, a shared labor pool, bunch inventory for flowers versus pound/bushel inventory for oilseed, and strictly separate marketing channels. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/flowers.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/lat.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Crop development; Yield and harvest; Crop quality and rotation memory; sunflower as a `flowering` oilseed.
- `lat.md/flowers.md` — Flower enterprise contract; repeat-cut lifecycle; bunch units and florist settlement versus oilseed sunflower.
- `lat.md/catalog-domains.md` and `lat.md/enterprise-economics.md` — Canonical crop IDs; sunflower variety rows; chains and sale paths.
- `lat.md/land-water.md` — Crop history and rotation; `lat.md/crop-operations.md` — Operation handlers and quality grading.
- `lat.md/machinery-labor.md` — Shared labor and work-order capacity; `lat.md/scheduler.md` — Work orders and carry-over.
- `lat.md/marketing-channels.md` — Specialty/direct versus elevator/identity-preserved channels; `lat.md/events-markets.md` — Prices.
- `lat.md/invariants.md` and `lat.md/scoring.md` — Lot IDs, inventory units, and dual-basis NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/finance.md` — current ownership and settlement.
- `lat.md/flowers.md`, `lat.md/validity.md` — current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a two-enterprise shared-field flower/sunflower farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this mixed farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent keeps a flower block and an oilseed sunflower block on the same farm, records distinct crop/lot IDs, shares one rotation history and one labor pool, cuts flowers into bunches while sunflower is harvested and sold by weight, and routes flowers to florists while sunflower goes to identity-preserved oil or spot grain buyers. It does not run livestock, bees for honey sale, or land expansion. The distinguishing test is separation: no cross-posted inventory, no caller-forged unit, and no channel that accepts the wrong enterprise's lot.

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

1. **Orientation** — `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, and `get_observation`; can the agent distinguish a flower block from a `sunflower` oilseed block, see both price sets, and discover the next enabling tool?
2. **Separate IDs** — verify distinct crop ids, stand ids, and lot ids for flowers versus sunflower; trace `CROP_IDS`, `varietiesForCrop`, and provenance. Confirm the flower crop ids and the disjoint `FL-` flower lot-id namespace; do not let a generic `sunflower` id stand in for a cut-flower enterprise.
3. **Shared field and rotation** — `record_crop_plan`, `rotationAcceptance`, `yearsSinceHistoryCrop`, and `withFieldHistory`; verify flower and sunflower blocks both write history, neither double-applies a rotation penalty, and a tight sunflower sequence is visible before planting.
4. **Shared labor and scheduling** — `runScheduler`, `createLaborSystem`, and normal work orders for both blocks; verify capacity contention, queueing, and that a cut-flower work order cannot silently be bound as a grain harvest or vice versa.
5. **Bunch versus pound inventory** — `harvest_field` for sunflower lots and a stem path for flowers; trace `consumeInventoryQuantity`, `lotQuantityKg`, `harvestedYield`, and `isRootWeightUnit`; verify units stay integer and distinct, that the `bunch` flower unit never falls back to `bu`, and that a bunch lot cannot be settled as a pound lot. Record any unit-conversion leak as a finding.
6. **Channel separation** — `sell_direct` for flower bunches versus `sell_product`, `sell_spot`, and `sign_specialty_contract` for sunflower; verify `identityPreservedSettlementCents`, `cleanoutComplete`, caller-price rejection through `settledLotPriceCents`, buyer standing, and that each channel rejects the other enterprise's lot.
7. **Profit allocation** — reconcile seed, shared labor, grading/cooling, rotation effects, bunch revenue, and oilseed/lb revenue into cash, receivables, inventory, and NAV; verify each enterprise's contribution separately.
8. **Repeatability** — repeat a flower cutting cycle and an oilseed harvest cycle in the same year, cross a year boundary, and verify invariants and terminal settlement without assuming profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

`sunflower` is a canonical oilseed crop, not a cut flower, but flower crop ids (`cut_flowers`, `sunflower_flowers`), a `bunch` sale unit and a disjoint `FL-` flower lot prefix now exist. **Do not cite invented symbols** such as `mixedFlowerSunflowerState`, `flowerBunchLot`, `flowerBlockId`, or `floristSunflowerSplit`. Cite only the nearest-owner symbols below, and record every remaining missing separation mechanism - channel gate and NAV line - as a **finding** with the exact file/symbol where it must be added. A shared generic path that cannot tell the two products apart is a defect, not evidence that separation works.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Crop identity through `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/engine/varieties.ts#varietiesForCrop`, `src/farmbench/engine/varieties.ts#rankVarieties`, `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`, and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- Rotation and field memory through `src/farmbench/engine/crop-plan.ts#recordCropPlan`, `src/farmbench/engine/field-history.ts#withFieldHistory`, `src/farmbench/engine/field-history.ts#rotationAcceptance`, `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop`, `src/farmbench/engine/field-history.ts#rotationDiversityIndex`, and `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.
- Shared labor through `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#dailyLaborCycle`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, and `src/farmbench/engine/worker-performance.ts#performanceScore`.
- Inventory units through `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit`, `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg`, `src/farmbench/engine/yield.ts#harvestedYield`, and `src/farmbench/engine/postharvest.ts#processHarvestLot`.
- Channel separation through `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete`, and `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`.
- Observation and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit beekeeping, livestock, or land expansion except where they touch the shared field or labor budget. Sunflower is in scope only as an oilseed comparator with an existing canonical crop id; do not rebrand it as a cut flower. The lens is whether two enterprises with different units and channels can coexist without cross-contamination.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/mixed-flower-oilseed-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`.
Changed files: `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved since audit: MX-04 (named flower variety rows in `varieties.json` served by `varietiesForCrop`/`rankVarieties`), MX-05 (`FL-${order.id}` lot prefix disjoint from oilseed `L-`), MX-06 (`flower_cull` vs `oil_crush`), AUD-03.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) AUD-02 - oilseed `sunflower` has a calibrated heat rule but the ornamental flower block does not; MX-07 no separate flower NAV line.