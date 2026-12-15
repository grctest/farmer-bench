# Prompt: The adaptive strategy-switching farmer (uncertainty-driven pivots)

You are auditing FarmBench for agentic readiness under **one narrow scenario: an adaptive farmer who changes strategy mid-season** in response to weather, market, subsidy, or loss signals. Instead of committing to one tech tree, this agent starts with a base enterprise and pivots (for example crops → pollination/bees → leased acreage → hired crew → a small herd) when evidence says the original plan is failing. The purpose is to find out whether *switching* works end-to-end through the public tool surface over a full 365-day season — not whether any single strategy works in isolation.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/state-model.md` — Core and extensions; Opening scenarios; Active domains; NAV views.
- `lat.md/state-seams.md` and `lat.md/invariants.md` — additive enterprise seams and fail-fast validation.
- `lat.md/simulation.md` and `lat.md/architecture.md` — canonical tick order, deterministic system sets, rulesets, and comparability.
- `lat.md/scheduler.md` — capacity, queued/active work, carry-over, resume, and Night automations.
- `lat.md/events-markets.md`, `lat.md/weather.md`, and `lat.md/information-programs.md` — observable triggers, forecasts, programs, insurance, and imperfect information.
- `lat.md/land-water.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, and `lat.md/crops.md` — the permitted pivot targets and their prerequisites.
- `lat.md/runner-scripts.md` — whole-farm planning, budgeting, and lifecycle-driver context.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, and `lat.md/season-workflows.md` — carry-over costs, terminal NAV, horizons, and comparable outcomes.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current tool ownership, observation plumbing, and remediation leads.

Understand how a mid-season mutation changes available tools, active domains, scheduled work, and terminal scoring without silently replacing the canonical system set.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of finishing profitable. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files a whole-farm plan, runs a crop base, reads alerts/forecasts/market reports, and pivots when conditions change — registering a new enterprise seam, buying or leasing land, hiring crew, or terminating a failing line — while keeping earlier domains alive. It does not try to maximize any one tech tree; success is a positive year after switch costs.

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

1. **Plan and monitor** — `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, and `get_observation`. Verify actual actions, dated information, deadlines, and enabling tools rather than assuming alerts appear before onset.
2. **Trigger detection** — follow a weather, market, program, or loss signal into a decision while the relevant planting, insurance, lease, or response window is still open; check forecast confidence, event lifecycle, and rejection recovery.
3. **Pivot A: add an enterprise** — `manage_bees action=establish`, `manage_poultry` with a registered action, or `buy_livestock`; verify new state presence activates the correct domain and that the next tick simulates it. Do not assume all enterprise tools are un-gated.
4. **Pivot B: acquire capacity** — `create_lease` or `buy_land`, `hire_worker`, `buy_machine`, and `activate_work_order`; verify newly materialized fields and hired hands enter `plant_field`, `get_action_capacity`, and scheduler qualification on the same run.
5. **Pivot C: exit or re-scope** — `cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, or `retire_enterprise`; verify sunk costs, wages, lease obligations, asset disposal, crop/lot effects, and domain deactivation before committing.
6. **Carry-over** — inspect `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, and `advance_one_day`; trace `autoResumeDecision`, paused/overdue orders, Night automation, and whether old enterprises keep incurring costs after the pivot.
7. **Outcome and repeatability** — verify plan variance, mixed-domain invariants, cash/NAV, and a second pivot or equivalent season path through day 365. A changed plan record is not proof that the new enterprise ran or that the year is profitable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/active-domains.ts#activeDomains`, `src/farmbench/engine/active-domains.ts#domainCapabilityMap`, `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`, `src/farmbench/engine/state/types.ts#FarmState`, and `src/farmbench/engine/state/types.ts#ExtendedSystemsState` — verify each pivot's activation evidence and ensure removal does not leave a dependent system or invalid optional seam.
- `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/systems.ts#standardSystemNames`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/tick.ts#runTick`, and `src/farmbench/runner/dispatcher.ts#createSession` — prove the system set remains fixed while newly present domains advance inside their canonical slots.
- `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`, `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `src/farmbench/engine/farm-plan.ts#farmPlanVariance`, `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`, and `src/farmbench/engine/observe.ts#buildObservation` — verify amendment/re-baselining, latest-plan selection, opportunity prerequisites, and bounded observation after each pivot.
- `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — check pause/resume/cancel semantics, content-addressed idempotency after phase changes, and work that silently stops after a strategy switch.
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, and `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` — verify exact public names/actions, cash gates, materialized field IDs, worker onboarding, and capacity prerequisites.
- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`, `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, and `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` — verify exit tools really remove or settle the intended enterprise without orphaning structures, contracts, inventory, or costs.
- `src/farmbench/engine/run-config.ts#resolveRunConfig`, `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` — keep ruleset/opening evidence explicit and compare mixed-domain opening/terminal NAV on the same basis.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState`, `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/tool-validation.ts#validateToolArgs` — check safe integers, duplicate IDs, caller-trusted economics, schema aliases, rollback, and persistence across the next tick.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not deeply audit any one enterprise's physics; the focus is whether pivots are reachable, additive, and non-destructive.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/adaptive-strategy-switching-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe.ts`.
Resolved since audit: F15-01 and F15-03 are fixed and re-verified; the opportunity-slice persona-critical slot and relevance are re-verified in current source.
Still open (Medium): F15-02 - `retire_enterprise target=livestock` clears herds without settling linked inventory, work orders or contracts (the apiary branch does).
