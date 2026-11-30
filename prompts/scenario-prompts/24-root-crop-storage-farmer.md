# Prompt: The root-crop storage specialist (potatoes and sugar beets)

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a root-crop farmer** growing potatoes and sugar beets, where the edge is curing, storability, blight/cure outcomes, and root-crop storage rather than grain drying. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crop-operations.md` — Quality grading; Hauling and storage; Valuation and moisture; Harvest losses and field history; Operation handlers.
- `lat.md/crops.md` — Soil; Crop development; Yield and harvest; Crop quality and rotation memory; Nutrients and fertilizer.
- `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — direct/specialty channels, elevator freight, spot pricing, and sale gates.
- `lat.md/enterprise-economics.md` — Varieties and soil grading; Chains and sale paths.
- `lat.md/compliance-trade.md` — label constraints, REI, food safety, and residue/traceability gates.
- `lat.md/environmental-systems.md` and `lat.md/weather.md` — blight-favoring weather, soil water, field work windows, and storage exposure.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — storage capital, inventory value, liabilities, and NAV.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — storage quality state, validation, current tools, and remediation leads.

Understand root weight units, the separation between grain drying and root curing, and how stored quality reaches lot quantity, grade, sale value, and NAV.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this root-crop farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent plants potatoes/sugar beets, manages blight and soil, harvests into graded lots, cures and stores them with catalog storability data, monitors storage quality decay, and sells through supported market/direct channels. It does not run grain elevators, livestock, bees, or processing lines.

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

1. **Orientation** — `get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, and `get_profit_levers`; verify planting/harvest windows, root price units, rotation pressure, and storage prerequisites.
2. **Acquisition and planting** — `order_input` and `plant_field`; verify `seed-potato` and `seed-sugar_beet` catalog IDs, seed units, rotation spacing, soil preparation, work-order activation, and field eligibility.
3. **Tending** — `scout_field`, `spray_field`, `fertilise_field`, and `irrigate_field`; verify label/REI/buffer gates, blight pressure updates, soil/nutrient effects, and work-window recovery.
4. **Harvest** — `harvest_field`; trace `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, harvest damage/rock ingestion, tare shrink, root units (`cwt` or `t`), grade, and `storageQuality` onto the lot.
5. **Cure and store** — optional `build_root_storage`, then `store_root_crop`; verify catalog `handling_class=root`, curing/storability fields, weight-capacity conversion, structure creation/cost, and Night `advanceStoredCropQuality`. `manage_storage prep_bin` is a bushel-bin action, not root preparation.
6. **Sale** — `sell_spot` and any registered direct/specialty path that supports the lot; verify evening phase, delivery requirements, grade/storage-adjusted price, root quantity/value consumption, freight, lien/withdrawal gates, and cash posting. Do not use `sell_product` for crop lots.
7. **Profit and repeatability** — reconcile seed, spray, storage capital, spoilage, freight, and sale proceeds; test long storage, grade downgrade, sale before/after curing, and a second lot/cycle through day 365. Separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`, `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, and `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, and `src/farmbench/engine/market-system.ts#createMarketSystem` — verify live harvest/Night callers (including any second root-shrink path), grade/storability changes, quantity shrink, and unit-safe rounding.
- `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`, `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`, and `src/farmbench/catalog/data/grain-handling.json` — check root profiles, cwt/t/short-ton conversion, capacity, structure costs, and rejection rollback.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, and `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` — trace root lot pricing, grade, quantity shrink/value, delivery, and caller-price rejection.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, and `src/farmbench/engine/application-constraints.ts#harvestAllowed` — verify spray/harvest gates and root quality attachment to the exact harvested lot.
- `src/farmbench/engine/drying.ts#safeStorageMoisture`, `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`, and `src/farmbench/tools/registry/storage.ts#storageToolEntries` — prove grain-only drying/bin prep is not incorrectly required for root curing or applied to root lots.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/observe.ts#buildObservation` — check structure/inventory valuation, safe-integer quantities, storage observations, and duplicate IDs across ticks.
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — verify exact root-tool arguments/aliases, typed validation, non-destructive failures, and persistence across the year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit grain/elevator, livestock, apiary, or value-added processing except where they share storage or sale plumbing.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/root-crop-storage-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`.
Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`.
Resolved since audit: none - every prior root-storage finding still reproduces in current source.
Still open (High): F24-01 - `store_root_crop` accepts caller `clampCondition`/`frostProtection` and persists it without requiring a real structure or posted protection cost.
