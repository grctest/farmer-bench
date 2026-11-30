# Prompt: The tile-drainage farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a wet-field drainer** whose edge is trafficability — installing tile, setting controlled-drainage outlets, repairing blowouts, and keeping ditches and waterways open so waterlogged fields work sooner. The purpose is to find out whether this narrower drainage tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — Drainage, Water operations, and Farm utilities.
- `lat.md/crops.md` — Soil and Yield and harvest.
- `lat.md/weather.md` — Work windows.
- `lat.md/finance.md` — Ledger and Night settlement.
- `lat.md/scoring.md` — NAV and outcomes.
- `lat.md/scheduler.md` — Work orders, Capacity, and Carry-over and resume.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current field-work, water, infrastructure, and observability owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/environmental-systems.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a drained operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this early-working farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent installs tile where it pays, sets outlets for controlled drainage, repairs blowouts promptly, and maintains ditches and waterways. It does not irrigate, trade, or run livestock — drainage is the whole edge, and unlike the irrigation farmer it removes water rather than adding it.

Record the exact seed, ruleset, opening scenario, and 365-day horizon for every run or artifact; do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, and `get_infrastructure_status`: are waterlogging, outlets, blowouts, condition, and inspection dues visible with enabling tools?
2. **Installation** — trace `install_tile`: field aliases, spacing/depth/coefficient bounds, frozen-ground and cash gates, catalog-derived cost, ledger posting, and the registry `*` phase versus dispatcher mutation locks.
3. **Operation** — trace `manage_water_ops action=outlet|block|unblock` and the live agronomy soil-water path; verify controlled-drainage retention, actual drainage, trafficability, and Night effects rather than stored settings alone.
4. **Failure** — trace storm blowout probability, automatic repair-order creation, `repair_tile`, activation/recovery, engine-derived repair cost, and duplicate-repair prevention.
5. **Infrastructure** — trace `register_infrastructure_asset`, `inspect_infrastructure_asset`, and `repair_infrastructure_asset` for ditches, culverts, lanes, and entrances, including seeded Night failures and field-work blocking.
6. **Field payoff** — verify earlier trafficability and work windows reach real field operations, yield, erosion/sediment loss, and harvest rather than only a status field.
7. **Profit** — compare tiled, neglected, blocked-outlet, and repaired fields through workable days, yield, crop sale gates, maintenance/repair cash, capital value, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify the `manage_water_ops` registry action metadata `manage_water`, exact outlet modes, phase locks, aliases, and required alternatives.
- `src/farmbench/engine/tile-drainage.ts#installTile`, `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`, `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor`, `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain`, and `src/farmbench/engine/tile-drainage.ts#tileReopensField`; search live callers and distinguish production settlement from pure or unwired helpers such as `src/farmbench/engine/tile-drainage.ts#drainageNightEffects`.
- The actual per-tick path through `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/soil.ts#isTrafficable`, and `src/farmbench/engine/work-windows.ts#assessWorkWindow`; verify settings change soil water and schedulable work.
- Failure and recovery through `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability`, `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `src/farmbench/engine/tile-drainage.ts#tileBlowoutRepairCostCents`, `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`, and `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; compare auto-queued repair work with direct `repair_tile`, including activation, capacity, cash, and idempotency.
- Infrastructure through `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`, `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState`, `src/farmbench/engine/automation.ts#runNightAutomations`, and `src/farmbench/engine/scheduler/index.ts#runScheduler`; verify Night failures, notices, repair recovery, and unique asset IDs.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`; verify capital and maintenance treatment, cash/ledger agreement, next-tick and year-boundary persistence, and repeat install/repair cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation scheduling, fertility, pest control, or marketing except where a drainage decision directly changes them. The lens is whether drainage is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/tile-drainage-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`.
Resolved since audit: L-63-1 (`projectFieldBlocks` populates drainage fields from `field.drainage`), TD-01 (`install_tile` validates caller design against `TILE_DESIGN_BOUNDS`), TD-03 (`drainageNightEffects` has a live Night caller at `automation.ts#runNightAutomations`).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) M-63-1 - storm blowout work orders are unbound and lack a `repair_tile` activation alias, so drainage stays throttled at 15%; M-63-2 has no drainage lens.