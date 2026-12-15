# Prompt: The solo do-it-yourself farmer (no employees)

You are auditing FarmBench for agentic readiness under **one narrow strategy: the farmer who does everything themselves**. This agent never hires a worker, never uses `assign_task`, and never delegates a work order; the owner is the entire crew. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is the strictest test of whether the phase clock, owner work capacity, and single-crew scheduler capacity are actually sufficient to run a profitable farm.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/machinery-labor.md` — Labor; Hiring, morale, and comp; Inputs and upkeep; Contractor capacity.
- `lat.md/scheduler.md` — Capacity; Scheduling loop; Carry-over and resume; Standing night automations; Supervisor hierarchy; Crew capacity caveat.
- `lat.md/simulation.md` — Phase clock; Tick ordering; Sleep and multi-day advance; `lat.md/runner-internals.md` — Phase control and reflection; Guards, limits, and validation; Phase advancement module.
- `lat.md/community-welfare.md` — Owner wellbeing; Owner work capacity; Animal care; Housing and pasture.
- `lat.md/tools.md` — Tool registry; Dispatcher sessions; Observations; `lat.md/tool-domains.md` — Registry groups; Dry run; Result codes; `lat.md/tool-catalog.md` — Machinery and labor; `lat.md/tool-plumbing.md` — System tool groups.
- `lat.md/crops.md`, `lat.md/livestock.md`, and `lat.md/crop-operations.md` — for whichever production the solo farmer chooses; `lat.md/finance.md` — Ledger; Night settlement; `lat.md/finance-night.md` — Lifecycle and structure wear; Insurance and payroll; Tax and obligations.
- `lat.md/agent-readiness.md` (absent from this checkout) — V4 scenario sweep (current implemented state); `lat.md/remediation-state.md` (absent from this checkout) — Agent-readiness v4 remediation sweep; `lat.md/code-quality-improvements.md` (absent from this checkout) — Error handling and trust boundaries; Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a one-person farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm alone and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent personally orders inputs, creates and activates work orders, drives machinery, tends animals/crops, advances phases and days, manages fatigue, and sells product. When the observation offers a `crewHint` pointing at `hire_worker`, it deliberately ignores it — hiring is out of scope for this persona.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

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

1. **Orientation** — `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, and `get_profit_levers`; does the solo owner see hours, fatigue, payable wall, queue state, resume conditions, and next enabling tools without a crew view?
2. **Acquisition** — `order_input`, `buy_machine`/`lease_machine`, and the boundary around `hire_contractor`/`get_contractor_market`; decide from current availability predicates whether custom work violates the persona, then verify delivery, machine condition/fuel, cash, and owner installation or operating hours.
3. **Work execution** — `start_work_order`/`activate_work_order` with only the owner as operator, `get_action_capacity`, qualification gates, `verify_field`, `manage_*` chores, `end_phase`, `advance_one_day` for a full-day cascade, `reflect`, and `end_day` only to close reflection; prove one-person capacity is neither silently supplemented nor deadlocked, and that round budgets do not truncate required work.
4. **Daily life loop** — owner fatigue, sustainable hours, rest days, and hero-schedule/slip risk; trace dispatcher recovery for paused owner-operated orders, including critical-alert wake, horizon clamping, and rest-day handling.
5. **Rest and resume** — sleep/Night settlement, carry-over, `autoResumeDecision`, repair or weather recovery, and `activate_work_order`; verify orders survive a rest day when conditions permit, operator pauses do not auto-resume, stale orders cancel with honest sunk costs, and the owner can resume without hiring.
6. **Production and sale** — whichever crops/animals the solo farm runs; follow a public path to a sellable lot, delivery or direct sale, cash/receivable, inventory reduction, and NAV, including all applicable sale gates and rejection recovery.
7. **Profit** — reconcile a fixed-seed 365-day solo year through owner hours, machinery/fuel, input costs, and sales to cash and NAV; repeat a second cycle and verify terminal state, invariants, and that the shipped scripted year is only committed-artifact evidence, not proof of a no-hire profitable persona.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/runner/phase-controller.ts#parseSleepRequest`, `src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS`, `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `src/farmbench/tools/registry/clock.ts#clockToolEntries`, and `src/farmbench/tools/registry/labor.ts#laborToolEntries` — trace three interactive phases plus Night, reflection, multi-day sleep, and `advance_one_day`; check round limits, horizon locks, idempotency reset, and no silent day skip.
- `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`, and `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` — verify owner workload, hours, and overtime limits remain operational constraints without owner life-event gates.
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`, `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel`, and `src/farmbench/engine/scheduler/index.ts#runScheduler` — derive real slots from the owner and serviceable fleet, enforce qualifications, preserve resumable orders, and expose a specific recovery tool for every pause.
- `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` — audit employed-worker predicates and dispatcher-only gates, ensure solo-required tools remain reachable, and check that `crewHint` is honest advice rather than a false prerequisite.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/runner/scripted.ts#runScriptedFarmYears` — reconcile owner/contractor costs, paused-order sunk costs, inventory, cash, debt, and NAV across ticks; treat the scripted driver and baseline as dated artifacts and never infer solo profitability from them.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Owner fatigue is in scope only as an operational constraint on tool availability and capacity; worker injury and illness remain staffing constraints for hired labour. Do not audit foreman/management tech trees since this persona never hires.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/solo-diy-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
Changed files: `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe.ts`.
Resolved since audit: SOLO-03 - `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` validates tool names at the attribution choke; SOLO-02 owner status publishes workload fields; SOLO-04 stale-paused suppression for unavailable tools.
Still open (High): SOLO-01 - no fixed-seed no-hire margin; the dated mixed-enterprise reference is unprofitable on seeds 1-3. Also open (Medium): the owner hour cap is not a binding gate in interactive phases - only Night checks `ownerHoursCap × overtimeMultiplier` (18h) at `src/farmbench/engine/scheduler/index.ts`; and cancellation never books sunk cost because `sunkCostPerAcre` has no caller (`src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel`).
