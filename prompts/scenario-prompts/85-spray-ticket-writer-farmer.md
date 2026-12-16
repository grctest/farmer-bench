# Prompt: The spray-ticket writer farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a ticket perfectionist** whose edge is documentation — writing complete spray tickets with precision fields so drift terms and stop-rule breaches price correctly and applicators execute exactly. The purpose is to find out whether this narrower spray-ticket tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/compliance-trade.md` — Documents and label constraints, Application label checks, Records and logbooks, Sprayer hygiene and changeover.
- `lat.md/crop-operations.md` — Interventions, Operation handlers, Harvest losses and field history.
- `lat.md/weather.md` — Daily weather, Field weather, Work windows.
- `lat.md/community-welfare.md` — Community standing, Owner work capacity.
- `lat.md/scheduler.md` — Work orders, Scheduling loop, Carry-over and resume, Capacity, Crew capacity caveat.
- `lat.md/machinery-labor.md` — Labor, Worker skill, authority, and standing rosters.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Lifecycle and structure wear, Transfers and compliance.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV and outcomes, Invariant hub, Foundation and extra.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — Registry groups, Work-order tools, Schema fallbacks, Argument normalization, Work-order variants.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — Current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-ticketed spray program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this exactly-executed spray program and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent writes complete tickets, grades their instruction quality, prices drift exposure honestly, and pays stop-breach charges when the ticket is violated. It does not decide pest strategy, check labels for legality, or clean sprayers — ticket quality is the whole edge, and unlike the label lawyer (who tests the gate) it tests the instruction: completeness, drift terms, and stop discipline.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and 365-day horizon for every evidence item. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's profitability; report technical support and economic viability separately.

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

1. **Orientation** — use `get_field_status`, `get_spray_stop_status`, `get_observation`, and `scout_field` to discover crop stage, recent scouting, trafficability, wind/rain, buffers, sensitive neighbours, inventory, qualified operators, and the next enabling tool. Verify that ticket inputs and stop status are visible before booking, not only after a breach.
2. **Ticket writing** — `spray_field` (`action=spray`, phase M/A/E) must accept `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre`, setup fields, and `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` with their aliases. Trace inventory reservation, malformed-ticket rejection, blank-ticket behaviour, and `OK` versus `QUEUED`; a proposed order needs `activate_work_order` with a serviceable machine and a `sprayer_applicator`-qualified operator.
3. **Instruction quality** — verify how `instructionText`/`instruction` is scored, persisted, audited, and consumed by spray settlement. Distinguish ticket completeness from wording quality and prove which one changes drift odds, rework, efficacy, or cost; a stored grade with no live consumer is not an implemented loop.
4. **Drift terms** — trace `get_spray_stop_status` and completed-order settlement through field weather, wind-scaled setback, downwind deposition, ticket buffer, read-back, and neighbour complaints. Verify that complete tickets reduce persisted drift exposure and that vague or blank tickets do not receive the same benefit.
5. **Stop breaches** — compare the ticket cutoff with observed field weather before and during execution. Determine whether the agent can stop/rebook safely or only discover a worked-through breach at completion; trace violation records, complaint routing, rebook labour/cash, notices, and non-destructive retry.
6. **Execution** — follow activation through `runScheduler`, operator qualification, machine wear/fuel, coverage/zone commits, `applySprayWorkOrder`, agronomy efficacy, and Night complaint/inspection passes. Exercise `verify_field` with `checkKind=coverage_check` and `spray_card`, plus pause/resume/cancel and `manage_sprayer` prerequisites where a registered load or contamination blocks the pass.
7. **Profit** — follow ticket-driven costs and crop effects through harvest lots, residue/quality sale gates, `sell_spot`/`settle_elevator`, ledger balances, and dual-basis NAV. Compare complete versus vague/blank tickets and breached versus stopped passes under the same fixed seed; verify a second spray cycle, year-boundary persistence, invariants, and terminal settlement without assuming profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check exact phase/domain, aliases, generated fallback keys, and duplicate/shadow entries for every named spray tool.
- Booking and activation through `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, and `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`. Verify rate × acres units, integer/lot quantity integrity, inventory ownership, machine/operator binding, certification gates, and queued-order recovery.
- Ticket parsing and economics through `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields`, `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness`, `src/farmbench/engine/spray-ticket-terms.ts#scoreSprayTicketInstruction`, `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier`, `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm`, `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketReworkHours`, `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop`, `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach`, and `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach`. Search all callers and prove instruction wording, completeness, read-back identity/day, buffer, and stop cutoffs reach live settlement rather than remaining advisory.
- Label/setup and drift geometry through `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks`, `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks`, `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, `src/farmbench/engine/weather.ts#driftSetbackDistanceM`, and `src/farmbench/engine/weather.ts#driftDepositionFactor`. Verify field/zone parity, fallback behaviour, and that caller-supplied buffer/setup values are validated and persisted.
- Completion and Night effects through `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`, `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`, and `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight`. Verify stop-breach postings occur once, complaints settle once, and the next tick sees the same truth.
- Operator skill and verification through `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, and `src/farmbench/engine/verification.ts#evaluateVerificationCheck`. Determine whether applicator skill actually changes spray execution; do not assume a harvest/task skill factor is a spray caller.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. Verify alerts name enabling tools, harvest/sale outlets consume the same residue and quality truth, NAV counts effects once, and `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` survives retries and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pest-threshold strategy, label legality, sprayer cleaning, or marketing except where a ticket decision directly changes them. The lens is whether spray tickets are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/spray-ticket-writer-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`.
Resolved since audit: No prior finding is resolved (T-01..T-04 all re-verified); T-02 gained a live `recordSprayStopBreachViolations` compliance consequence, which strengthens the fine but is not a control fix.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) T-01 - blank/vague tickets book and run identically; `sprayTicketCompleteness` only prices drift and never gates booking, and strict mode exists only as a proxy lens.