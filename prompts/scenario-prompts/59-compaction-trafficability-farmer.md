# Prompt: The compaction-and-trafficability farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a soil-structure guardian** whose edge is timing and restraint — staying off wet fields, reopening them sooner with drainage, and relieving compaction so roots and trafficability recover. The purpose is to find out whether this narrower structure tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Soil; Crop development; Tillage strategy and field plans.
- `lat.md/land-water.md` — Drainage; Water operations; Farm utilities.
- `lat.md/enterprise-economics.md` — Varieties and soil grading.
- `lat.md/weather.md` — Work windows; Field weather.
- `lat.md/crop-operations.md` — Operation handlers.
- `lat.md/scheduler.md` — Work orders; Scheduling loop; Carry-over and resume.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a structure-protecting operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this untrafficked farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent checks trafficability before every field pass, waits out wet spells, uses drainage to reopen fields early, and prices compaction relief against its cost. It does not manage fertility, pests, or markets — soil structure is the whole edge, and unlike the tillage-policy farmer it tests the wait-or-go decision rather than the tillage system.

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

1. **Orientation** — use `get_field_status` (`*`), `get_drainage_risk` (`*`), and `get_field_microclimate` (`*`) to read trafficability, reason, texture, water-filled pore space, compaction, tile/outlet condition, and local weather. Verify that the observation and scheduler use the same gate.
2. **Wait-or-go** — compare `plant_field` and `harvest_field` (`*`, mutations blocked during non-interactive Night), `spray_field` (`M/A/E`), and `start_work_order` (`M/A/E`). Verify default refusal/pause on untrafficable ground, the explicit `trafficOverride:true` path, extra mud wear/fuel, and `activate_work_order`/resume recovery; do not assume every operation shares one gate.
3. **Drainage assist** — use `install_tile` (`*`, mutation blocked during non-interactive Night), `manage_water_ops` (`M/A/E`) with `outlet`, `block`, or `unblock`, and `repair_tile` (`M/A/E`). Trace installation cost, daily drainage, effective coefficient, trafficability gain, blowout probability/state, repair cost, and waterway/outlet constraints into the next field pass.
4. **Tillage interaction** — use `set_tillage_system` (`M/A/E`) and `start_work_order operation=till` (`M/A/E`), then bind through `activate_work_order`. Trace `TILLAGE_POLICIES`/`tillagePolicyFor` and `applyFieldOperationCompletion` into residue, erosion, fuel/wear, compaction relief, and no-till refusal; verify the public path rather than inventing a `till_field` tool.
5. **Compaction pricing** — trace `compactionUplift` from implement weight, tyre pressure, traffic lane, and wetness into persisted compaction, and `compactionYieldFactor` into quality. `compactionUplift` is a state increment, not a price; any cost must come from actual operation/fuel/wear settlement.
6. **Windows** — use `manage_work_windows action=read|enable` (`M/A/E`) and `get_field_microclimate` (`*`). Trace `workWindowForDay`, `advanceWorkWindowNight`, and `assessWorkWindow` into smoke/lightning/trafficability statuses for spray, harvest, and outdoor work, including default-enabled caching and next-day recovery.
7. **Profit** — reconcile waiting, lost work windows, drainage capital/repair, tillage, fuel/wear, compaction drag, and yield against terminal NAV. Repeat a wet-spell/reopen cycle and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`, and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; check exact phases, action aliases, and mutation behavior during Night.
- `src/farmbench/engine/soil.ts#isTrafficable`, `src/farmbench/engine/soil.ts#soilTrafficabilityReason`, `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture`, `src/farmbench/engine/soil.ts#wiltingPointMmForTexture`, `src/farmbench/engine/soil.ts#infiltrationCapacityMm`, and `src/farmbench/engine/soil.ts#hydraulicConductivityMmPerHour`; verify dynamic water-filled pore space and frozen-ground thresholds.
- `src/farmbench/engine/tile-drainage.ts#installTile`, `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`, `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain`, `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor`, `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability`, `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`, and `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`; identify the live Night/field callers.
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`, `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor`, and `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` through `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` and `src/farmbench/engine/scheduler/index.ts#runScheduler`; verify fuel/wear and residue/compaction effects settle once.
- `src/farmbench/engine/soil-grading.ts#compactionUplift` and `src/farmbench/engine/soil-grading.ts#compactionYieldFactor` through `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` and `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`; distinguish state mutation from cost and yield drag.
- `src/farmbench/engine/work-windows.ts#workWindowForDay`, `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`, `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `src/farmbench/engine/work-windows.ts#workWindowAlerts`, and `src/farmbench/engine/work-windows.ts#workWindowGate`; verify the owner-only Night caller in `src/farmbench/engine/labor-system.ts#createLaborSystem`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted trafficability/weather/outlet claims, mm and kPa units, duplicate tile/order/notice IDs, traffic-override accounting, blocked-outlet and blowout recovery, paused-order resume/cancel costs, rollback after rejected work, and persistence across the next tick.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, pest control, irrigation scheduling, or marketing except where a trafficability decision directly changes them. The lens is whether soil-structure protection is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/compaction-trafficability-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`.
Changed files: `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/scheduler/index.ts`.
Resolved since audit: CT-03 - `applyTileBlowout` is called from `agronomy-field-weather.ts` and emits `NOTICE-TILE-BLOWOUT`; `repairTileBlowout` lives in `tile-drainage.ts`.
Still open (Medium): CT-01 - no single shared trafficability gate covers every operation; CT-02 `trafficOverride:true` has no capability/variance prerequisite.
