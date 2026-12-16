# Prompt: The minimum-input flower farmer (low-cost cut-stem min/max)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a minimum-input flower farmer** who min/maxs a cut-flower enterprise on cheap seed, direct seeding, no plugs, almost no fertilizer or spray, hand labor, and a lean or absent cooler, accepting lower stem grade in exchange for the lowest possible cash outlay. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/flowers.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/lat.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Crop development; Yield and harvest; Crop quality and rotation memory; `flowering` stage and quality stress.
- `lat.md/flowers.md` — Flower enterprise contract; Repeat-cut lifecycle; grade ladder; cold chain and florist settlement.
- `lat.md/crop-operations.md` — Operation handlers; Quality grading; Hauling and storage; hand-versus-machine operations.
- `lat.md/machinery-labor.md` — Inputs and upkeep; owner hours and hand labor; `lat.md/information-programs.md` — cheap information latency.
- `lat.md/marketing-channels.md` — Direct channels and standing; `lat.md/events-markets.md` — low-end price bands.
- `lat.md/finance.md` and `lat.md/finance-night.md` — Ledger, Night settlement, lifecycle cash pressure.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/catalog-domains.md` — current ownership and unit conventions.
- `lat.md/flowers.md`, `lat.md/validity.md` — current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a no-frills cut-flower enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this shoestring flower farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys the cheapest eligible seed, direct-seeds rather than buying plugs, skips fertilizer and spray work orders, pulls weeds and cuts stems by hand, uses no paid cooler or the smallest possible holding space, and sells lower-grade bunches cheap to florists and farm stands. It does not run grain, livestock, protected structures, or a premium contracts desk. Its whole edge is cost minimization, so trace whether low input spend actually changes pest pressure, grade, shelf life, and realized price rather than being cosmetic.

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

1. **Orientation** — `get_input_market`, `get_field_status`, `get_profit_levers`, and `get_observation`; can the agent see the cheapest seed lots, current stand/quality state, no-input options, and the next enabling tool without buying anything?
2. **Cheap establishment** — `order_input` for the lowest-cost seed, `plant_field` with direct seeding, `seedRateSeedsPerAcre` and `requireSeedInventoryForPlantOrder`; verify deposit, short fill, seed units, and that skipping plugs is a real path rather than an unmodeled convenience.
3. **No-spray / no-fert tending** — deliberately avoid `createSprayWorkOrder`, `createFertilizerWorkOrder`, and `spray_field`; use `scout_field` and hand weeding instead. Trace whether `fieldPestQuality`, `dailyQualityProduct`, and `floweringHeatGroup` actually degrade when inputs are withheld, and whether alerts stay actionable.
4. **Hand cutting** — `harvest_field` with `createLaborSystem`/`dailyLaborCycle` capacity; verify owner-hour charges, per-cut labor cost, hand-cut feasibility, fatigue exposure, and unique lot IDs for each repeat cut.
5. **Lean grading** — `process_harvest_lot` with minimal or no `buildPostharvestLine`; verify whether a no-line path exists, whether grade is downgraded for skipped inputs, and whether the agent can still sell a positive-quantity graded lot.
6. **Frugal holding** — `get_storage_status`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, and `advancePostharvestNight`; verify shelf life without a cooler, one-time spoilage, and that no hidden cooler prerequisite blocks the sale. Record the absence of a lean/no-cooler flower path as a finding.
7. **Low-price direct sale and margin comparison** — `sell_direct`/`sell_product` with `settledLotPriceCents` and `directPremiumPct`; compare realized margin against a high-input baseline under the same seed, and verify caller-price rejection, standing/capacity gates, and one-time cash posting.
8. **Profit and repeatability** — reconcile cheap seed, saved input spend, hand labor, spoilage, and lower grade/price into cash and NAV; repeat a second low-input cycle, test guard paths, and keep technical support separate from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Flower crop ids (`cut_flowers`, `sunflower_flowers`), a `bunch` sale unit and a no-cooler decay mode exist, but there is no low-input flower preset and no lean holding tier: `flowerCoolingGate` still requires a serviceable cooler for harvest and holding. **Do not cite invented flower symbols** such as `lowInputFlowerMix`, `noSprayFlowerStand`, `handCutStemLot`, or `leanCooler`. Cite only the nearest-owner symbols below, and record every missing flower-specific low-input path, cost lever, grade degradation rule, or shelf-life variant as a **finding** with the exact file/symbol where it belongs. Absence of a live caller is evidence the min/max strategy is unsupported, not proof it works.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Cheap seed and direct seeding through `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/engine/input-market.ts#placeInputOrder`, `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `src/farmbench/engine/input-market.ts#supplierOrderFill`, `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- Input-withholding effects through `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`, `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`, and `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- Hand-cut labor and per-cut cost through `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/labor-system.ts#dailyLaborCycle`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- Lean grading and holding through `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `src/farmbench/engine/postharvest.ts#advancePostharvestNight`, `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`, and `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- Sale and margin through `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/direct-channels.ts#directPremiumPct`, `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit greenhouse climate, irrigation capital, premium contracts, or herd tech trees except as a cost baseline for the margin comparison. The lens is whether a deliberately low-input flower strategy is technically supported and economically viable at the same seed as the high-input alternative.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/minimum-input-flower-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`.
Changed files: `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/drying.ts`.
Resolved since audit: MI-04 (per-cut labour now posts a real `labor`/`cash` ledger line in `applyFlowerHarvestCompletion`), MI-06 (`flower_cull` admits cull bunches), AUD-03 (`buyerStandingBlock` before pricing), HI-04 (flower ids in `TRANSPLANT_CROPS`); the stale no-flower premise is false in current source.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Critical) no cooler-free harvest/holding path - `flowerCoolingGate` still queues whole-field harvest and refuses `hold_produce` without a serviceable cooler; (High) zoned flower harvest in `harvestZone` stamps no cooler holding and bypasses that gate; (Medium) MI-05 is only half-resolved - no-cooler decay is modeled but `holdFlowers` never sets `holdingMode`; AUD-02 no flower heat branch.