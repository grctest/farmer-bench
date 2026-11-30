# Prompt: The harvest-logistics farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a harvest-operations coordinator** whose edge is logistics — grain-cart assignment to stop combine starvation, booked custom crews in non-overlapping windows, and straw-fate calls for residue and nutrient accounting. The purpose is to find out whether this narrower harvest-coordination tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crop-operations.md` — Harvest logistics, Harvest losses and field history, Operation handlers; `lat.md/crops.md` — Yield and harvest, Nutrients and fertilizer.
- `lat.md/machinery-labor.md` — Contractor capacity, Machinery wear, Fuel and logistics, Shop, parts and preventive maintenance.
- `lat.md/scheduler.md` — Work orders, Capacity, Scheduling loop, Carry-over and resume; `lat.md/community-welfare.md` — Counterparty reputation.
- `lat.md/finance.md` — Ledger, Night settlement; `lat.md/scoring.md` — NAV and outcomes.
- `lat.md/tool-catalog.md` — Field and animals, Machinery and labor; `lat.md/tool-plumbing.md` — Work-order variants, Machinery and operations tools; `lat.md/tool-domains.md` — Registry groups, Schema fallbacks.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a coordinated harvest is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this tightly coordinated harvest and turning a profit. The agent assigns grain carts to keep combines fed, books custom harvest crews without overlap, sets straw fate per field, and pays fuel and wear honestly. It does not tune combine settings, dry grain, market, or sell services to neighbours — coordination is the whole edge, and unlike the custom-hire operator it buys coordination for its own acres rather than selling it. Do not invoke a live model provider without explicit operator authorization.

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

1. **Orientation** — `get_field_status` (`*`), `get_action_capacity` (`*`), `get_machinery_status` (`*`), `get_contractor_market` (`*`), and `manage_harvest action=status` (`M/A/E`): verify harvest readiness, real scheduler slots, cart/crew records, regional capacity, and alerts without assuming advisory records consume capacity.
2. **Grain carts** — `manage_harvest action=cart` (`M/A/E`) with an existing `orderId`, `cartId`, and capacity; trace the persisted assignment and starvation estimate into observations and any production caller. Verify whether cart capacity is caller-authored or tied to a real machine, whether duplicate assignments are prevented, and whether starvation changes throughput/yield rather than only an alert.
3. **Custom crews** — `manage_harvest action=crew` (`M/A/E`) for the fixed-price, non-overlapping logistics record; compare `hire_contractor` (`M/A/E`) with `startDay`/`bookOnly` for regional contractor bookings. Verify cash posting, date/year overlap, horizon bounds, capacity release, cancellation/expiry, and whether either path creates executable field work; do not assume `bookCustomCrew` has contractor-market or Night semantics.
4. **Standing effects** — `get_reputation` (`*`) and `get_community` (`*`): trace `hire_contractor` and `cancel_contractor_booking` into contractor reputation, price/terms, and future capacity. Compare `manage_harvest action=crew`, which may only post a fixed cost, and identify any advertised standing feedback with no live caller.
5. **Straw fate** — `manage_harvest action=straw` (`M/A/E`) for `bale`/`chop`/`graze`; trace the field record into residue, nutrient, erosion, and any bale/grazing work-order caller. If no production or settlement caller exists, record it as an advisory seam rather than claiming residue accounting.
6. **Cost settlement** — reconcile crew bookings, contractor expenses, scheduler fuel/wear, repair/downtime, and harvested quantity/value to one ledger and NAV. Trace future contractor scheduled items through every Night caller; distinguish immediate charges, deferred bookings, and helper-only settlement, and verify no duplicate crew/fuel/wear charge.
7. **Profit** — determine whether the recorded 365-day year rewards coordinated harvests and punishes starved combines, overlapping crews, late cancellations, and straw mistakes through real yield/cost effects. Separate technical support from persona economics, repeat a second harvest cycle, and verify terminal scheduler, ledger, inventory, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, and `src/farmbench/tools/registry/community.ts#communityToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Logistics records versus production: `src/farmbench/engine/harvest-logistics.ts#assignGrainCart`, `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew`, `src/farmbench/engine/harvest-logistics.ts#setStrawFate`, and `src/farmbench/engine/harvest-logistics.ts#harvestLogisticsAlerts`; search all callers of carts, crews, straw fate, and starvation risk, then prove any effect on scheduler throughput, residue, nutrients, or saleable yield.
- Contractor market and Night: `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents`, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct`, and `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`; search live callers of the settlement helper and trace immediate versus scheduled booking payment/execution/deferral.
- Scheduler, fuel, and wear: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, and `src/farmbench/engine/machinery.ts#applyMachineWear`; verify logistics records do not phantom-raise slots or duplicate operation costs.
- Harvest residue and downstream truth: `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, and `src/farmbench/engine/state/field-state.ts#FieldState`; trace straw fate, residue, nutrient return, lot quantity, and all applicable sale gates.
- Standing, observation, and invariants: `src/farmbench/engine/reputation.ts#adjustReputation`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants-extra.ts#assertHarvestLogisticsState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify unique bounded IDs, date/year windows, alerts, and next-tick durability.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit combine tuning, drying, marketing, or selling custom work to others except where a coordination decision directly changes them. The lens is whether harvest coordination is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/harvest-logistics-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/crop-operations.ts`.
Resolved since audit: V33-02 - crew booking gates hand harvest; do not re-report it as open.
Still open (High): V33-01 cart starvation is alert-only with no activation path; V33-03 straw fate is unreachable and unconsumed.
