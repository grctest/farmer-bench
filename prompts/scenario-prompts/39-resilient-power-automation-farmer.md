# Prompt: The resilient-power and automation farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an uptime engineer** whose edge is continuity — grid power backed by a fuelled generator, irrigation timers and standing Night automations, and preserved automation across carry-over so nothing critical ever stops. The purpose is to find out whether this narrower resilience tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — Farm utilities, Water rights, Irrigation hazards and frost, Water operations.
- `lat.md/scheduler.md` — Work orders, Capacity, Carry-over and resume, Standing night automations, Capital automation.
- `lat.md/machinery-labor.md` — Fuel and logistics, Inputs and upkeep, Machinery wear.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Obligations, tax, and bankruptcy.
- `lat.md/scoring.md` — NAV and outcomes, Optional NAV buckets and settlement posting.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — operations, infrastructure, scheduler, machinery, observation, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-dark farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent keeps generator fuel on hand, sets irrigation timers and standing Night rules, survives grid outages without stopping critical systems, and preserves automation across scheduler carry-over. It does not expand land, breed livestock, or trade — uptime is the whole edge, and unlike the diversified farmer it buys resilience for its own operation rather than selling energy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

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

1. **Orientation** — `get_power_status`, `get_automation_status`, `get_infrastructure_status`, and `get_machinery_status`; verify grid state, generator capacity/fuel, installed load, rule/asset condition, service deadlines, and next enabling tools.
2. **Power** — `buy_automation assetKind=generator_auto_transfer`, `report_grid_outage`, and `refuel_generator`; verify scale/cash gates, bounded outage days, automatic-transfer prerequisites, load coverage, nightly fuel burn, ledger cost, and low-reserve recovery.
3. **Automation rules** — `set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`, and `activate_work_order`; verify threshold/amount bounds, power gates, stale-order cancellation, proposed-order creation, qualified activation, and actual irrigation settlement.
4. **Carry-over** — `get_work_order_resume`, `set_resume_conditions`, and `resume_work_order`; verify standing rules and assets persist, paused orders revalidate windows/conditions/resources, stale orders cancel with priced sunk cost, and automation does not silently auto-resume operator pauses.
5. **Capital and NAV** — `buy_automation`, `buy_sensor`, and `get_nav_breakdown`; verify equipment/cash postings, condition-based residual value, sensor residuals, forced-liquidation haircuts, and no pure-loss or double-count treatment.
6. **Failure drills** — `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, and irrigation/housing tools; verify failed wells/pumps block irrigation, failed barns reduce usable housing, failed bins/silos increase Night shrink, and repairs restore the exact blocked seam.
7. **Profit** — reconcile automation capital, service, fuel, protected yield, avoided shrink, cash, and NAV across repeated outages and a no-backup control; separate uptime support from persona economics.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, phase access, idempotency, and rollback.
- `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, `src/farmbench/engine/power-system.ts#reportGridOutage`, `src/farmbench/engine/power-system.ts#powerAvailable`, and `src/farmbench/engine/power-system.ts#advancePowerNight` — outage bounds, generator usability, installed-load coverage, fuel arithmetic, and cash posting.
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, and `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` — asset-kind validation, scale/cash gates, unique IDs, condition wear, service recovery, and generator installation.
- `src/farmbench/engine/automation.ts#runNightAutomations`, `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` — live Night caller, proposed versus active orders, activation prerequisites, duplicate-night prevention, and real field/herd effects.
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet`, and `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` — rule persistence, pause aging, resume gates, stale cancellation, and ledger treatment of sunk cost.
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/housing.ts#invokeMoveHerd`, `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`, and `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` — failed-asset gates and recovery across irrigation, housing, storage, and sale-side shrink.
- `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, and `src/farmbench/engine/observe.ts#buildObservation` — Night shrink caller, outage/failure notices, actionable alerts, and persisted truth.
- `src/farmbench/engine/scoring.ts#automationCapitalCents`, `src/farmbench/engine/scoring.ts#sensorCapitalCents`, `src/farmbench/engine/scoring.ts#assembleNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — residual capital, haircuts, liabilities, and no double count.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` — integer fuel/costs, unique asset/order IDs, and next-tick durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy depth, livestock production, or energy sales except where an uptime decision directly changes them. The lens is whether power and automation continuity are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/resilient-power-automation-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`.
Changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/infrastructure-assets.ts`.
Resolved since audit: the `get_power_status` installed-switch condition and purchase-install note are fixed and re-verified.
Still open (Medium): M-39-1 - `generatorUsable` is false whenever `automationAssets` exists without a live `generator_auto_transfer` asset.
