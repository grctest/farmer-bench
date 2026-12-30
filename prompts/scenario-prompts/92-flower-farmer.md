# Prompt: The cut-flower farmer (annual repeat-cut bunch enterprise)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cut-flower farmer** who raises annual bloom crops from seed or plugs, takes several cuts from the same stand, grades and bunches stems, cools them, and sells bunches direct to florists and flower shops. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/crops.md` — Crop development; Yield and harvest; Crop quality and rotation memory; the `flowering` phenology stage.
- `lat.md/crop-operations.md` — Operation handlers; Quality grading; Hauling and storage; Specialty post-harvest and protected cultivation.
- `lat.md/catalog-domains.md` and `lat.md/enterprise-economics.md` — Canonical crop IDs; Chains and sale paths; inventory units.
- `lat.md/marketing-channels.md` — Direct channels; `lat.md/events-markets.md` — Markets and prices; `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/machinery-labor.md` — Labor and hand-cut capacity; `lat.md/weather.md` — Field weather and work windows.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/state-seams.md` — current tool ownership, work orders, and NAV.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an annual repeat-cut flower enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this flower farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys flower seed or plugs, establishes a bloom stand, tends it through a `flowering` stage, harvests the same stand several times, grades and bunches stems into inventory, holds them in a cooler, and sells bunches through a florist-facing direct channel. It does not run broad-acre grain, livestock, bees, or a processing factory beyond its own bunch/cooler line.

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

1. **Orientation** — use `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, and `get_observation`; can the agent discover a bloom-capable crop id, a stem or bunch unit, a cooler asset, a florist channel, and the next enabling tool before buying seed?
2. **Establishment** — `order_input` for seed/plugs, `raise_transplants`/`plant_transplants` where a compatible crop exists, and `plant_field`; verify catalog crop compatibility, seed units, next-morning delivery, work-order binding or queueing, and stand creation into `createCropStand`.
3. **Bloom and tending** — `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, and `release_beneficials`; trace `stageForGdd`, `FLOWERING_GDD_FRACTION`, `floweringHeatGroup`, label/REI gates, and weather windows into live quality instead of advisory notes.
4. **First cut** — `harvest_field` into inventory; verify the cut consumes the correct stand fraction, mints a unique provenance lot, uses a stem/bunch unit rather than `bu`, and leaves the stand open for another cut.
5. **Repeat cuts** — schedule a second and third cut from the same stand; verify regrowth, per-cut labor/energy charges, cut counts, unique lot IDs, and that a first cut does not terminate the stand as a grain harvest would.
6. **Bunch grading and cooling** — `build_postharvest_line` and `process_harvest_lot`; trace graded-lot minting, stem-to-bunch conversion, grade table, daily capacity, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, cooler capacity/energy, and one-time spoilage. Record any cooler-capacity or bunch-grade gap as a finding.
7. **Florist sale** — `sell_direct` and `sell_product` with `get_market_channels`/`get_market_standing`; verify channel acceptance, standing and capacity, caller-price rejection through `settledLotPriceCents`, buyer standing, cash versus receivable posting, and one-time inventory consumption.
8. **Profit and repeatability** — reconcile seed/plugs, hand labor, cooling, spoilage, and bunch revenue into cash, inventory, and NAV; repeat a second planting-to-sale cycle and cross a year boundary, keeping technical support separate from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

FarmBench now has flower crop ids (`cut_flowers`, `sunflower_flowers`), a bunch sale unit, a flower cooler asset, and `florist_direct`/`flower_cull` channels, but no `manage_flower`/cut-flower tool. **Do not cite hypothetical flower symbols** (for example `manage_flower`, `cutStemLot`, `bouquetLine`, `flowerCooler`, or `floristContract`) as if they existed. Cite only the current nearest-owner symbols below, and record every missing flower-specific tool, state field, unit, grade table, Night pass, sale gate, observation, invariant, or NAV bucket as a **finding** naming the exact file/symbol where it would have to be added. A nearest-owner trace that stops at a generic crop or postharvest path is evidence of absence, not proof of a flower loop.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Crop identity and establishment through `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/engine/varieties.ts#varietiesForCrop`, `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, and `src/farmbench/engine/phenology.ts#createCropStand`.
- Bloom and repeated-cut semantics through `src/farmbench/engine/phenology.ts#stageForGdd`, `src/farmbench/engine/phenology.ts#FLOWERING_GDD_FRACTION`, `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`, `src/farmbench/engine/yield.ts#yieldPotential`, `src/farmbench/engine/yield.ts#harvestedYield`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/engine/labor-system.ts#createLaborSystem`.
- Grading and cooling through `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/postharvest.ts#advancePostharvestNight`, `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, and `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`.
- Sale parity through `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, `src/farmbench/engine/direct-channels.ts#directSalePriceCents`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, and `src/farmbench/engine/food-safety.ts#traceabilityComplete`.
- Observation and durability through `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit broad-acre grain, livestock, apiary, or land-expansion tech trees except where they supply an input to the flower enterprise (seed, plugs, cooler energy, field access). Employee management is in scope only as a hand-cut labor-cost input. The lens is whether an annual repeat-cut bunch enterprise is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/flower-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`.
Changed files: `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/flower-quality.ts`.
Resolved since audit: AUD-01 is resolved on the source side - the flower enterprise is implemented end-to-end (`FLOWER_CROP_IDS`, `flower-contract.ts`, `applyFlowerHarvestCompletion`, `florist_direct`/`flower_cull`); also AUD-02's heat-rule half (`floweringHeatGroup` routes both flower ids and `FLOWERING_HEAT_RULES` has entries for them), FF-03 cull outlet, FF-04 cooler gate, AUD-03 `buyerStandingBlock`, HI-04 transplant crops.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) FF-05 - no separate flower NAV line; flower value rides the shared inventory and growing-crop buckets.