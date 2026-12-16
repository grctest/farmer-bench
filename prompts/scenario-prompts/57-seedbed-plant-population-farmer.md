# Prompt: The seedbed and plant-population farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a stand-establishment specialist** whose edge is emergence — tuning seed populations, seedbed preparation, and downforce so every acre emerges even and stress-tolerant. The purpose is to find out whether this narrower establishment tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crop-operations.md` — Interventions; Nutrient uptake and settlement; Valuation and moisture; Operation handlers.
- `lat.md/crops.md` — Soil; Crop development; Planting timing and weather losses; Yield and harvest.
- `lat.md/machinery-labor.md` — Inputs and upkeep.
- `lat.md/weather.md` — Daily weather; Field weather; Work windows.
- `lat.md/scheduler.md` — Work orders; Capacity; Scheduling loop; Carry-over and resume.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-emerged stand is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this even-emerging farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sets populations per crop and field, prepares seedbeds, tunes downforce, and replants only when populations truly fail. It does not manage fertility, pests, or markets — emergence is the whole edge, and unlike the planting-window farmer it tests how the seed goes in rather than when.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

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

1. **Orientation** — use `get_field_status` (`*`), `get_soil_status`/`get_soil_report` (`*`), and `get_replant_advice` (`*`) to read texture, water-filled pore space, trafficability, prior stand, seed/lime/compaction state, emerged population, and replant feasibility. Verify that blocked fields name the enabling operation.
2. **Populations** — read `get_seed_population_guide` (`*`), then use `plant_field` (`*`, mutation blocked during non-interactive Night) with `seed_units`/`seedUnits` and optional `targetPopulationPerAcre`/`targetPopulation`. Verify catalog seed-rate units, population-factor capping, out-of-band warnings, seed inventory availability, and seed-cost math.
3. **Seedbed and downforce** — use `plant_field` arguments `planterDepthIn`/`planterDepth`, `downForcePsi`/`down_force_psi`/`downForce`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, and `configure_machine` arguments `implementWeightKg` and `tyrePressureKpa`. `plantingSeedbedFactor` consumes depth, population, downforce, and saturation; there is no separate public seedbed-preparation tool, and plate/meter mismatches must be traced beyond warnings.
4. **Planting settlement** — pass `machine_id`/`machineId` and `operator`/`operatorId`/`operator_id` to activate, or verify automatic binding/queueing through `maybeActivateCropWorkOrder` and `bindRunnableCropWorkOrder`. Seed is charged only for a bound order; trace `applyCropWorkOrderCompletion` into `createCropStand`, inventory debit, establishment factors, and work-order status.
5. **Early threats** — trace `createAgronomySystem`, `frostKillFactor`, and `crustingEmergenceLossFraction` into stand loss; use `get_replant_advice` and `get_field_status` before `plant_field replant:true`. Verify failed-stand gating, remaining-GDD feasibility, zone-specific behavior, and `terminate_crop`/replant recovery rather than assuming automatic replanting.
6. **Stand value** — trace `growingCropValueCents` and `computeNav` against persisted population, seed quality, establishment, and stress. Verify `get_field_status` and NAV disclose thin-stand value and that a queued or proposed order is not valued as a completed stand.
7. **Profit** — reconcile seed, machine/operator time, fuel/wear, establishment loss, replant, yield, and NAV. Repeat a planting-to-stand cycle and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, and `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`; check required planting alternatives, aliases, fallback schema keys, and phase/domain gates.
- `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, and `src/farmbench/engine/crop-interventions.ts#downForceEstablishmentFactor`; verify actual saturation input and every establishment caller.
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, and `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; trace proposed/queued/active/reserved states and seed charging.
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` and `src/farmbench/engine/phenology.ts#createCropStand`; verify plant-effect fields survive scheduling and zone fanout and that inventory/cash post once.
- `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `src/farmbench/engine/timing-curves.ts#replantTriggered`, and `src/farmbench/engine/agronomy.ts#createAgronomySystem`; distinguish live Night effects from read-only advice.
- `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `src/farmbench/engine/soil.ts#isTrafficable`, `src/farmbench/engine/soil.ts#soilTrafficabilityReason`, and `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture` through `src/farmbench/engine/scheduler/index.ts#runScheduler`; verify traffic override, pause/resume, and no phantom stand value.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted population/downforce/seedbed claims, seeds versus plants and per-acre versus total units, duplicate work-order/lot/notice IDs, fractional inventory quantities, queued-order charging, rollback after activation failure, zone consistency, and actionable recovery for trafficability or equipment blocks.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit variety choice, fertility, pest control, or marketing except where an establishment decision directly changes them. The lens is whether stand establishment is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/seedbed-plant-population-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/tools/registry-work-order-planting.ts`.
Resolved since audit: SP-03 - `crustingStandFactor` is explicitly deprecated and work moved to `crustingEmergenceLossFraction`, whose live callers pass actual texture.
Still open (Medium): SP-01 re-derives as F-SP-02 - no catalog-default target population, so the thin-stand and replant alerts are dead by default (`get_field_status` does publish `targetPlantsPerAcre` when an order sets it); SP-02/F-SP-03 - mismatched plate/meter or unverified cleanout only produces warnings.
New (High): F-SP-01 - zoned planting trusts a caller `seedSkuId` at the signed-programme gate and persists it as lot identity.
