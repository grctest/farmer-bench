# Prompt: The regenerative no-till / cover-crop crop farmer

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a soil-health-driven crop farmer** who uses no-till/reduced-tillage, companion cover crops, and biological/organic soil amendments instead of conventional tillage and synthetic-only inputs. The purpose is to find out whether this narrower production tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Tillage strategy and field plans; Intercropping and polyculture; Soil amendments and biologicals; Nutrients and fertilizer; Crop quality and rotation memory.
- `lat.md/crop-operations.md` — Nutrient uptake and settlement; Operation handlers; Quality grading; Hauling and storage.
- `lat.md/nutrient-herd-detail.md` — Uptake shapes; Recommendations; Timing and retention.
- `lat.md/land-water.md` — Crop history and rotation; Irrigation timing; Drainage.
- `lat.md/environmental-systems.md` — soil/water physics, nutrient plans, and environmental readiness.
- `lat.md/enterprise-economics.md` — Varieties and soil grading.
- `lat.md/scheduler.md`, `lat.md/simulation.md`, and `lat.md/state-seams.md` — work-order completion, tick effects, and field-local records.
- `lat.md/marketing-channels.md`, `lat.md/finance.md`, and `lat.md/scoring.md` — harvest sale, input costs, and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — current intercropping/amendment/field-work ownership and remediation leads.

Understand which policy fields are advisory, which alter actual work completion, and how cover/amendment effects reach soil, crop quality, and sale value.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this regenerative crop farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sets a no-till/strip-till policy, records a crop plan and budget, plants a cash crop with a companion cover, applies compost/biochar/mycorrhizal inoculant/seed treatment, terminates the cover for its nitrogen credit and residue, and harvests/sells the cash crop. It does not run livestock, bees, processing, or greenhouse capital.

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

1. **Orientation** — `get_field_status`, `get_soil_status`, `get_field_budget`, `get_crop_guide`, and `get_intercrop_status`; verify rotation, soil pH/nutrients/water, tillage policy, cover status, and input prerequisites before planting.
2. **Policy and plan** — `set_tillage_system`, `record_crop_plan`, and `get_field_budget`; verify the field's persisted `tillageSystem`, caller-supplied budget assumptions, amendment/replan behavior, and whether later operation handlers read the policy.
3. **Inputs and planting** — `order_input`, `plant_field`, `plant_intercrop`, and `apply_soil_amendment`; verify seed/cover/amendment catalog IDs, delivery timing, costs, field eligibility, work-order activation, and amendment caps.
4. **Tending** — `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, and `get_amendment_status`; trace `amendmentUptakeFactor`, `amendmentWaterFactor`, slow N release, cover competition, and work-window/label gates. `graze_cover_crop` is out of scope for this no-livestock persona and must not be required.
5. **Termination** — `terminate_intercrop` or a `till` work order that terminates cover biomass; verify minimum age, N credit, residue, water/erosion/compaction effects, and a useful refusal when a `till` order violates no-till policy.
6. **Harvest and sale** — `harvest_field`, storage/drying as applicable, and `sell_spot`; verify rotation/amendment/cover effects reach grade/yield/value, lot identity, delivery gates, and cash exactly once.
7. **Profit and repeatability** — reconcile cover seed, amendment, field-work, storage, and sale costs; test a second cover cycle or equivalent season path and year-boundary persistence of multi-year amendments. Separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, and `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` — verify policy persistence, no-till refusal, residue/compaction/fuel/wear effects, and live completion callers.
- `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `src/farmbench/engine/soil.ts#applyNutrients`, `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, and `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` — trace one nutrient ledger, cover credit, uptake, and harvest export without per-tick inflation.
- `src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone`, `src/farmbench/engine/field-history.ts#rotationAcceptance`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` — verify rotation history is updated and consumed by planting/quality rather than only displayed.
- `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`, `src/farmbench/engine/intercropping.ts#plantIntercrop`, `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `src/farmbench/engine/intercropping.ts#intercropFactor`, and `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` — check seed costs, competition, termination age, N/residue return, and duplicate-year behavior.
- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES`, `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`, `src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor`, `src/farmbench/engine/soil-amendments.ts#amendmentWaterFactor`, `src/farmbench/engine/soil-amendments.ts#amendmentNitrogenCredit`, and `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` — verify paid records, slow effects, neutral absent state, and live agronomy consumers.
- `src/farmbench/engine/crop-plan.ts#recordCropPlan`, `src/farmbench/engine/crop-plan.ts#cropPlanBudget`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, and `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` — distinguish caller budget assumptions from realized ledger/yield truth.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` — verify activation, qualified resources, completion effects, pause/resume, and rollback.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — check amendment/cover bounds, caller economics, schema aliases, duplicate IDs, and tick/year persistence.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, bees, greenhouse, or processing tech trees except where they supply an amendment or a sale path.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/regenerative-no-till-cover-crop-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`.
Changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry/intercropping.ts`.
Resolved since audit: none - every prior cover-crop finding still reproduces in current source.
Still open (Medium): F22-01 - `cropPlanLedgerVariance` matches postings by memo substring on `plan.fieldId` rather than a structured field, miscounting plan variance.
