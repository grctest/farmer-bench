# Prompt: The integrated two-enterprise farmer (cross-domain seams)

You are auditing FarmBench for agentic readiness under **one narrow scenario: a farmer running exactly two linked enterprises** — for example a cattle-and-crop loop (forage → herd → manure → fields), or a bee-and-crop loop (pollination → crop yield → honey). The point is to test a *moderate* scope: narrower than the whole farm, but wide enough that two domains must interact through shared seams. The purpose is to find out whether the integration works end-to-end through the public tool surface over a full 365-day season — not whether each domain works alone.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Forage enterprise; Intercropping and polyculture; Nutrients and fertilizer; Soil amendments and biologicals; Yield and harvest.
- `lat.md/crop-operations.md` — Nutrient uptake and settlement; Quality grading; Operation handlers; Value-added processing only if shared.
- `lat.md/livestock.md` — Herds; Detail levels; Apiary; Dairy and processing.
- `lat.md/livestock-systems.md` — Nutrition and growth; Housing and grazing; Welfare and husbandry; Movement, processing, and reportables.
- `lat.md/environmental-systems.md` — Manure application; Waste handling; Manure storage and valorization.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md` — coexistence and cross-domain validation.
- `lat.md/simulation.md` and `lat.md/scheduler.md` — canonical tick order, shared capacity, work orders, and carry-over.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — separate output settlement and combined NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current cross-domain tool ownership and integration leads.

Understand the two chosen loops as state flows with shared capacity and settlement, not as two independent checklists.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running both enterprises profitably. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Choose one linked pair — cattle + crop forage, or bees + crop pollination — and carry it through: produce/share feed or pollination, manage the partner enterprise, return manure/honey, and sell both outputs. Do not add a third enterprise, processing line, or managerial layer.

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

1. **Orientation** — `get_field_status`, `get_herd_status` or `get_apiary_quality`, `get_profit_levers`, and `get_observation`; verify both domains, their prerequisites, care/work deadlines, and shared capacity before starting.
2. **Shared input** — for cattle+crop, trace `manage_forage` or a valid hay lot into `manage_livestock action=feed` (or `mix_tmr` only for a compatible ruminant ration); for bees+crop, trace `manage_bees action=place` into the live crop pollination factor. Verify exact action names and the receiving domain's persisted input.
3. **Partner enterprise work** — feed, water, care, health, planting, spraying, harvest, and work orders for the second domain; verify `get_action_capacity`, qualification, and whether one enterprise can starve the other.
4. **Return flow** — `manage_manure` haul/compost and `apply_manure` into soil nutrients, or honey harvest/grading into a saleable lot; verify real state mutation, inventory identity, and no duplicate nutrient or product credit.
5. **Work-order interaction** — competing `plant_field`, `harvest_field`, forage, and livestock chores; verify activation, scheduler priority, preemption, carry-over, pause/resume, and overdue auto-cancel without losing an enterprise's work.
6. **Sales** — settle both outputs through their proper tools (`sell_spot`, `sell_forage`, `sell_product`, or apiary harvest/sale paths) without cross-contaminating lots or bypassing withdrawal, lien, or quality gates.
7. **Profit, invariants, and repeatability** — keep both domains valid through the year, reconcile combined NAV and shared costs, and repeat the seam cycle. A coexistence count is not proof that the cross-domain flow changed production or cash.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/active-domains.ts#activeDomains`, `src/farmbench/engine/state/types.ts#FarmState`, `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/tick.ts#runTick`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — prove both domains coexist, advance in canonical order, and remain valid after every seam mutation.
- `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, `src/farmbench/engine/livestock-ration.ts#evaluateRation`, and `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` — trace actual hay/silage lot creation, feed consumption, and the absence of a parallel feed economy.
- `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `src/farmbench/engine/grazing.ts#grazePaddock`, and `src/farmbench/engine/soil.ts#applyNutrients` — verify standing-cover consumption, herd reserves, manure return, rest limits, and nutrient mass balance.
- `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/bees.ts#effectiveHives`, `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`, and `src/farmbench/engine/agronomy.ts#fieldPestQuality` — verify placement is persisted and actually read by crop quality/yield, not merely observed.
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`, `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`, `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, `src/farmbench/tools/registry/manure.ts#manureToolEntries`, and `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` — trace haul/compost/application into one nutrient ledger with capacity and compliance gates.
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `src/farmbench/engine/apiary-quality.ts#honeyGrade`, and `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` — verify honey lot identity, quality/withdrawal gates, and cash settlement.
- `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, and `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` — verify shared resource contention, queued activation, preemption, and recovery across both domains.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/observe.ts#buildObservation` — check separate lot settlement, caller-controlled prices, combined NAV, and observations for both enterprises.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not add a third enterprise or deep managerial hierarchy; the focus is the seam between two domains. Household, succession, and retirement tools remain out of scope.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`.
Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/scheduler/capacity.ts`.
Resolved since audit: F19-01 (pollination settlement at harvest) is fixed and re-verified at its current symbol owner; no other integrated finding closed in this window.
Still open (Medium): F19-02 - the forage head-day budget alerts do not bind to actual herd consumption/ration state.
