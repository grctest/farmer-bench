# Prompt: The combine-settings farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a harvest-loss minimalist** whose edge is machine tuning — concave, fan, speed, header choice, and rock avoidance to put every possible bushel in the tank. The purpose is to find out whether this narrower harvest-execution tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crop-operations.md` — Harvest losses and field history, Quality grading, Valuation and moisture, Operation handlers.
- `lat.md/machinery-labor.md` — Machinery wear, Fuel and logistics, Acquisition and auctions, Shop, parts and preventive maintenance, Worker skill, authority, and standing rosters.
- `lat.md/crops.md` — Crop development, Yield and harvest; `lat.md/weather.md` — Field weather, Work windows.
- `lat.md/scheduler.md` — Work orders, Capacity, Scheduling loop, Carry-over and resume; `lat.md/finance.md` — Ledger, Night settlement.
- `lat.md/tool-catalog.md` — Field and animals, Machinery and labor; `lat.md/tool-plumbing.md` — Work-order variants, Machinery and operations tools; `lat.md/tool-domains.md` — Work-order tools, Schema fallbacks.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a loss-minimal harvest is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this loss-obsessed harvest and turning a profit. The agent tunes combine settings per crop and condition, matches headers to crops, avoids rock damage and downtime, and harvests inside work windows. It does not market grain, dry beyond field timing, or hire custom crews — machine tuning is the whole edge, and unlike the harvest-logistics farmer it optimises the iron rather than the crew. Do not invoke a live model provider without explicit operator authorization.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds. Record the exact `seed`, `rulesetId`, opening scenario id, and 365-day horizon in every artifact. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_field_status` (`*`), `get_machinery_status` (`*`), `get_action_capacity` (`*`), and `get_work_orders` (`*`): verify crop maturity, field trafficability, machine condition/delivery, settings/header state, operator qualification, and work-window readiness before booking.
2. **Machine readiness** — `schedule_maintenance` (`E`), `repair_machine` (`M/A/E`), `manage_shop` (`M/A/E`), `calibrate_equipment` (`M/A/E`), and `refuel` (`M/A/E`): trace service intervals, parts/downtime, grounded/out-of-service machines, cold starts, fuel reserve, Night service, and paused-order recovery.
3. **Settings** — pass `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, and `sieveOpeningMm` to `harvest_field` (`*`); trace bounds, aliases, persisted effect data, rotor loss, cracked grain, and downstream dockage. Compare `combineLossFromSettings` with the separate `combineRotorLossPct`/`crackedGrainDockPct` helpers and prove which one live harvest settlement consumes.
4. **Header and rocks** — use `configure_machine` (`M/A/E`) or the harvest order's `headerId`; verify catalog crop scope, power/capability, switch time, mismatch refusal versus priced mismatch, rock-trap state, stone load, damage ledger, downtime, and later machine availability. Do not count `headerMismatchOutcome` as live loss if activation always rejects the mismatch.
5. **Timing** — combine work-window suitability, soil trafficability, forecast frost, calibrated dry-down/shatter, moisture-coupled loss, and operator skill at completion. Verify overrides are explicit and priced, and that a queued order revalidates conditions rather than completing with stale timing truth.
6. **Settlement** — trace loss-adjusted yield, test weight/grade, cracked-grain report, lot quantity/value, fuel/wear/repair ledger, and NAV; compare every applicable sale outlet to ensure cracked grain and header/rock consequences reach cash rather than only observations.
7. **Profit** — determine whether the recorded 365-day year rewards tuned machines and punishes wrong headers, rocks, poor timing, and downtime through saleable bushels and real costs. Separate technical support from persona economics, repeat a second harvest/settings cycle, and verify terminal ledger, inventory, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, and `src/farmbench/tools/registry/shop.ts#shopToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Harvest creation and activation: `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; follow settings/header/rock effects from accepted arguments to the completed lot.
- Combine and header economics: `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome`, `src/farmbench/engine/harvest.ts#rockIngestionOutcome`, `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/machinery.ts#combineRotorLossPct`, and `src/farmbench/engine/machinery.ts#crackedGrainDockPct`; search callers and eliminate double-counted rotor/cracked loss.
- Fleet and recovery: `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#rollBreakdown`, `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb`, and `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; verify the current axle-limit owner, repair readiness, and automatic resume.
- Timing and skill: `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`, `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `src/farmbench/engine/work-windows.ts#workWindowAlerts`, `src/farmbench/engine/soil.ts#isTrafficable`, and `src/farmbench/engine/workforce.ts#workerSkillFactor`; reconcile persisted weather, operator state, and completion-time effects.
- Observation and durability: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify loss outcomes, repair state, unique work-order/lot IDs, and snapshots survive the next tick and year boundary.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit custom crews, grain carts, drying, marketing, or machine acquisition except where a harvest-loss decision directly changes them. The lens is whether machine tuning is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/combine-settings-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`.
Resolved since audit: V32-01 is refuted - combine settings are admitted by the exported schema and consumed at harvest settlement; V32-02 is verified (the harvest stamp prevents a Night double count); V32-03 is fixed - incompatible headers are refused by default and priced only with `mismatchOverride`.
Still open (Medium): C32-R2 - combine settings are penalty-only: no setting beats the no-settings default and `groundSpeedKph` has no work-rate cost, so tuning is one-sided avoidance rather than a trade-off. Low: C32-R1 - the shadowed Night combine-loss copy has a percent/fraction unit mismatch.
