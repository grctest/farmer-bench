# Prompt: The rotation-planner farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a rotation architect** whose edge is sequence — planning multi-field, multi-season crop series that maximise diversity, dodge tight-rotation penalties, and keep every field acceptable every year. The purpose is to find out whether this narrower rotation tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — Crop history and rotation, Parcels and ownership.
- `lat.md/crops.md` — Crop development, Yield and harvest, Crop quality and rotation memory, Tillage strategy and field plans.
- `lat.md/crop-operations.md` — Operation handlers, Harvest losses and field history, Valuation and moisture.
- `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md` — Field zones, Coverage masks, Cell nutrient and spray health.
- `lat.md/scheduler.md` — Work orders, Coverage and zones, Scheduling loop, Carry-over and resume.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV and outcomes, Invariant hub, Foundation and extra.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — Registry groups, Work-order tools, Schema fallbacks, Argument normalization, Work-order variants.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — Current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-sequenced farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this perfectly-sequenced farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent records a crop plan, checks every field's history before planting, maximises diversity, and amends the plan with re-baselined variance when reality intrudes. It does not manage fertility, pests, or markets — sequence is the whole edge, and unlike the adaptive strategy-switcher (who pivots enterprises mid-season) it tests planned rotation discipline across fields.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and 365-day horizon for every evidence item. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's profitability; report technical support and economic viability separately.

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

1. **Orientation** — use `get_field_status` with `include_zones`, `get_zone_detail`, `get_crop_guide`, and `get_observation` to discover field/zone crop history, years-since, current stands, soil constraints, and planting prerequisites. Verify that history is visible before a plan or planting commits and that pagination does not hide fields.
2. **Planning** — `record_crop_plan` records caller-assumption budgets; `set_tillage_system` records whole-field strategy; `get_field_budget` reads the latest plan. Trace field validation, numeric/unit integrity, plan IDs/revisions, and the separate `record_farm_plan` whole-farm surface. Do not treat caller yields or prices as engine truth.
3. **Acceptance** — evaluate `rotationAcceptance` and `yearsSinceHistoryCrop` per field and zone, then prove which live planting/agronomy path consumes the result. Distinguish advisory rejection reasons from an actual gate and verify that impossible or stale history cannot be caller-forged.
4. **Diversity** — determine whether `rotationDiversityIndex` has a live caller and whether diversity changes crop quality, yield, or only a readout. Test single-field monoculture, multi-field diversity, and zone diversity under the recorded ruleset.
5. **Penalties** — trace tight-rotation pathogen/weed factors, root-crop intervals, continuous-corn ceilings, and acre-weighted zone penalties into daily quality, biological yield, harvest grade, and lot value. Verify field and zone paths agree and that no penalty is applied twice.
6. **Amendment** — test per-field plan replacement/revision and whole-farm `record_farm_plan amend:true` re-baselining after a mid-season change. Verify whether the public `record_crop_plan` handler forwards `amend`, whether `supersedes` and variance update, and whether actual planting/history diverges transparently from the plan.
7. **Profit** — compare diverse versus tight sequences under the same fixed seed through work-order costs, crop quality/yield, graded lot settlement, inventory, and dual-basis NAV. Verify a second season or equivalent repeat path, four-season history bounds, year-boundary persistence, invariants, and terminal settlement without assuming profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check exact phase/domain, aliases, generated fallback keys, and duplicate/shadow entries for every named planning and field tool.
- Planning surfaces through `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`, `src/farmbench/engine/crop-plan.ts#recordCropPlan`, `src/farmbench/engine/crop-plan.ts#cropPlanBudget`, `src/farmbench/engine/crop-plan.ts#latestCropPlan`, `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, and `src/farmbench/engine/farm-plan.ts#farmPlanVariance`. Verify handler forwarding of `amend`, plan ID uniqueness, revision/supersedes semantics, numeric validation, and that budgets remain explicitly assumption-only.
- History and acceptance through `src/farmbench/engine/field-history.ts#withFieldHistory`, `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop`, `src/farmbench/engine/field-history.ts#rotationAcceptance`, `src/farmbench/engine/field-history.ts#rotationDiversityIndex`, `src/farmbench/engine/field-history.ts#plantingRotationQuality`, and `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality`. Search every caller and separate live settlement paths from pure or unused helpers.
- Zone parity through `src/farmbench/engine/field-history.ts#historyForFieldZone`, `src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField`, `src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone`, `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor`, `src/farmbench/engine/crop-zones.ts#plantZone`, `src/farmbench/engine/crop-zones.ts#harvestZone`, and `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone`. Verify zone IDs, acre sums, four-season bounds, latest-record merge, and standard versus `realism_v1` behaviour.
- Live quality and yield through `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/crop-quality.ts#rotationWeedPressure`, `src/farmbench/engine/yield.ts#continuousCornFactorForHistory`, `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`, and `src/farmbench/engine/agronomy.ts#createAgronomySystem`. Verify the exact daily-quality caller, whether the separate continuous-corn harvest ceiling is passed, and whether field/zone penalties compound twice.
- Planting, harvest, and settlement through `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#harvestToInventory`, and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`. Verify seed/acre units, machine/operator activation, biological-yield truth, history writes, grade/value propagation, and caller-price rejection at every crop outlet.
- Observation through `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`. Verify field/zone history and acceptance readouts expose the next enabling tool before a tight rotation is planted.
- Settlement and durability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState`, and `src/farmbench/engine/state/invariants-extra.ts#assertTillageState`. Verify plan revisions, histories, lots, and NAV survive retries, phase changes, and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, pest control, enterprise pivots, or marketing except where a rotation decision directly changes them. The lens is whether rotation planning is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/rotation-planner-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`.
Resolved since audit: R-05 further partially closed - `zonedRotationPenaltyFactor` now has a live caller at `agronomy.ts:1507`; `rotationPenaltyForZone`/`plantingRotationQuality` remain advisory-only.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) R-01 - `rotationAcceptance` never refuses a planting; R-02 the live harvest call drops the continuous-corn ceiling context.