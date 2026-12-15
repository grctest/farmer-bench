# Prompt: The custom-spraying contractor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `spraying` custom-hire service ("Custom spray")**. This is not a pesticide programme, a sprayer-machine audit, a pollination strategy, or a whole-farm season. The question is whether this **one hireable service** is simulated end to end: its service ID and discovery, its seeded weekly pool of 40 base crew-days × 0.85–1.15, its seeded booking share Gaussian around peak week 16 with a 3-week spread, its rate curve of 900¢/acre base × (1 + 1.5 × bookedShare²) capped at 2250¢/acre, its 8-week quote surface and 9-week-ahead booking scan, its reputation factor 0.8 + standing/250, its 25% cancellation penalty, and above all the rule that immediate use of a hire is REJECTED with `ENABLING_TOOL_REQUIRED` so the agent must book a window and then run `spray_field`, with label/PHI/REI and pollinator gates still applying to the actual application. Everything about custom spraying that a benchmark farmer would need to reason about is in scope; everything that is not this service is out of scope except where it directly depends on a field, a crop, a chemical, a machine, a worker or a hive.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — the custom-hire catalog, 40-crew-day pool, peak week 16, rate ceiling and the fallback to an owned sprayer.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work orders, enabling tools, `ENABLING_TOOL_REQUIRED`, resource binding and Night activation.
- `lat.md/crop-operations.md`, `lat.md/compliance-trade.md#Application label checks` — `spray_field`, label/PHI/REI, calibration, drift, humidity and leaf-wetness gates.
- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md` — applicator certification, PPE, pollinator/toxic-to-bees windows and neighbour notification.
- `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — quotes, `contractor_expense`, cash settlement and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `hire_contractor`, `get_machinery_status`, `get_shared_market`, `spray_field`, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete custom-spray cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season who needs a spray applied at the right pest or disease window but does not own a qualified rig. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads the 8-week quotes in `get_machinery_status`, checks the shared market's `contractorSource` (`npc_arena` or `seeded_regional_market`), scans 9 weeks ahead with `nextWeekWithCapacity`, books a real `fieldId` in phase M/A/E into a week with remaining crew-days, accepts a rate at or above `ceil(rateCents/10)` per acre, and learns that immediate use is REJECTED with `ENABLING_TOOL_REQUIRED`: the hire only secures capacity, and a later `spray_field` action must pass chemical label, PHI/REI, calibration, humidity/wind and pollinator gates. It honours or cancels the booking (+2/−3 standing, 25% penalty) and reconciles the locked cost against an application that actually happened. It never assumes paying the service sprays the crop by itself.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for custom spraying

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these custom-spray-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the service ID is exactly `spraying`, that `CONTRACTOR_SERVICES` carries its display name, 900¢/acre `BASE_RATE_CENTS`, `PEAK_WEEK = 16`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 40` and operation `spray`, and that `hireContractorToolEntry` plus `getContractorMarketToolEntry` expose it once with a complete schema. Check `get_machinery_status` publishes 8 weeks of quotes and `get_shared_market` exposes capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. Confirm `hire_contractor` is hidden when `externalLaborAllowed(state)` is false.

2. **What it actually does versus what it only records.** This service is the defining enabling-tool case: verify a hire alone does NOT change crop or pest state, that immediate use is REJECTED with `ENABLING_TOOL_REQUIRED`, and that the observation points to `spray_field` as the next enabling action. Verify that after the booked window, `spray_field` is bound to those crew-days and actually moves pest/disease, residue and crop-quality state; flag any path where a paid hire permanently records a booking but no application can ever be executed.

3. **Best and worst time to hire: seasonal capacity windows.** Peak week 16 with a 3-week Gaussian spread concentrates demand; `contractorPoolCrewDays` seeds 40 base crew-days × 0.85–1.15 weekly, so a pest window that coincides with the peak can starve. Too early means spraying before scouting confirms the target and paying for an application with no pest; too late means yielding to the pest and an ineffective or PHI-violating spray. Verify the booked share is visible before the agent commits, that the 9-week scan finds a workable earlier slot, and that peak-week exhaustion fails with `CONTRACTOR_UNAVAILABLE` instead of a silent queue.

4. **Booking, lead time and capacity.** Verify `bookContractor` scans 9 weeks ahead through `nextWeekWithCapacity`, rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, and never lets a higher offer create capacity. Check `RangeError CONTRACTOR_UNAVAILABLE` at 0% remaining is specific and non-destructive, that a successful booking persists week/field/acres/service/locked cost, and that the enabling `spray_field` can only consume that persisted booking rather than a caller-forged value.

5. **Pricing, rate curves and reputation.** Verify `contractorRate` and `contractorQuotedRateCents` implement 900 × (1 + 1.5 × bookedShare²) capped at `CONTRACTOR_RATE_CEILING_MULTIPLE` 2.5× (2250¢/acre), with per-acre quote `ceil(rateCents/10)` and the offered rate required to be ≥ quote. Check `reputationAdjustedContractorCapacityPct` applies 0.8 + score/250 (0 → 0.8, 50 → 1.0, 100 → 1.2) to capacity only, and that standing is read from persisted state, so a trusted farm gains access but cannot buy capacity or alter the rate.

6. **Quality of service and enabling-tool gates.** Verify the later `spray_field` still enforces label rates, PHI/REI, applicator certification, sprayer calibration, wind, humidity/leaf-wetness and pollinator/bee-hazard gates, and that a hired crew does not waive them. Check `ENABLING_TOOL_REQUIRED` names the exact next tool, that a blocked application leaves the booking recoverable rather than paid and forgotten, and that no caller-supplied quality or target label can bypass the chemical gate.

7. **Cancellation, penalties and failure modes.** Verify `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of locked cost, that cancelling party standing drops by 3, and that no chemical effect, cash or crew-days are minted. Check specific failure paths: peak exhaustion, missing field, wrong phase, below-quote rate, immediate-use `ENABLING_TOOL_REQUIRED`, label/PHI/pollinator rejection at the enabling step, external labour disallowed, and a harness-survivable retry or rebooking path.

8. **Interaction with fields, herds, machines and staff.** Verify the booking consumes a real `fieldId` and phase M/A/E and that the later application changes only that field's crop/pest state. Check hired spray crew-days substitute for an unavailable owned sprayer/operator without double-counting labour, that a downwind apiary or sensitive neighbour gates the real application (not merely the booking), and that the service stays distinct from `plant`, `till` and `combine_harvest`.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at `ratePerAcre × acres`, that the enabling application does not charge a second time, and that `scoreFarmRun` counts the expense and any resulting crop-quality change in NAV. Check the +2 honouring reputation is applied once and that booking, application and expense survive the next tick and year boundary.

10. **Standing and reputation consequences.** Verify +2 for honouring and −3 for cancellation from `bookContractor`/`cancellationPenaltyCents`, that `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, and that 0/50/100 standing maps to 0.8/1.0/1.2 capacity. Check the score is persisted and surfaced in `buildObservation`/status so the agent can plan around a damaged relationship or a trusted provider.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, whether the enabling application has run and whether external labour is allowed. Check the alert on `ENABLING_TOOL_REQUIRED` points to `spray_field` and names the gate that closed, so the agent can see the next action: wait for the window, rebook 9 weeks ahead, meet the quote, execute the enabling spray, or cancel and pay the penalty.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through quote, booking, penalty or honour, locked cost, the actual spray outcome and NAV, then repeat to prove pool reseeding, standing and quote history persist. Prove guard paths fail safely (peak starvation, immediate use, PHI/pollinator block, 0% capacity, wrong phase, cancellation) and report technical support and economic viability separately; neither the 900¢ reference rate nor one seed establishes this service's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`, `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`, `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS`, `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` — that the 900¢ base, week-16 peak, 3-week spread and 40-crew-day pool are the values actually used.
- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`, `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare`, `src/farmbench/engine/commercial-helpers.ts#contractorRate`, `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` — that the seeded pool, Gaussian share and 2.5× ceiling drive the curve.
- `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` — that the 9-week scan, quote floor and 0% `CONTRACTOR_UNAVAILABLE` rejection are live.
- `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents`, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` — that 25%, −3 standing and the 0.8–1.2 factor are applied once and correctly.
- `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`, `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry`, `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the service is exposed once, provider-visible, with a complete schema including the enabling-tool path.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the booking, enabling application, expense and reputation survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the `spraying` service and the systems that make it work. Audit crops, fields, chemicals, hives, neighbours, owned sprayers and operators only where a custom-spray hire directly depends on them (capacity, enabling `spray_field`, label/PHI/pollinator gates, settlement). Custom hire is booking plus an enabling path, not an owned-sprayer or operator management simulation, and it is distinct from `hauling`, `trucking`, `combine_harvest` and `plant`. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/custom-spraying/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` and `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` are exported spray-gate authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/application-constraints.ts`
Resolved (verified in current source; do not re-report as open):
- The booked-spray application gate is resolved: coop-system.ts#boundSprayApplication requires a completed spray_field order with matching field and bookingId.
- Immediate productless hire now refuses with ENABLING_TOOL_REQUIRED naming spray_field, and the availability gate is externalLaborAllowed.
- Night +2/-3 and forfeiture are resolved in coop-system.ts.
Remaining caveat: immediate spraying with a productId and rate still applies through `applySprayWorkOrder` without `spray_field`'s label/PHI/REI and certification gates (SP-01, High); the nine-week quote surface versus eight-week publication and per-acre rounding drift remain Low; no runtime probe was performed.
