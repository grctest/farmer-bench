# Prompt: The custom grain-hauling contractor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `hauling` custom-hire service ("Custom grain haul")**. This is not a grain-marketing strategy, a truck-machine audit, an elevator-delivery simulation, or a whole-farm season. The question is whether this **one hireable service** is simulated end to end: its service ID and discovery, its seeded weekly pool of 60 base crew-days × 0.85–1.15, its seeded booking share Gaussian around peak week 31 with a 3-week spread, its rate curve of 700¢/acre base × (1 + 1.5 × bookedShare²) capped at 1750¢/acre, its 8-week quote surface and 9-week-ahead booking scan, its reputation factor 0.8 + standing/250, its 25% cancellation penalty, and crucially whether it is honestly **recorded only** — a booked cost and crew-day ledger with no field effect, distinct from the elevator haul booking that actually moves grain. Everything about custom hauling that a benchmark farmer would need to reason about is in scope; everything that is not this service is out of scope except where it directly depends on a field, a bin, a buyer, a machine, a worker or a truck.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — the custom-hire catalog, 60-crew-day pool, peak week 31, rate ceiling and haul capacity.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work orders, haul operations, resource binding and Night activation.
- `lat.md/crop-operations.md#Hauling and storage` — hauling and storage, freight, bin drawdown and what an elevator delivery actually moves.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — buyer channels, the 8-week quotes, `contractor_expense`, freight and NAV.
- `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/compliance-trade.md` — counterparty standing, CDL/farm-exemption distinctions and axle limits.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `hire_contractor`, `get_machinery_status`, `get_shared_market`, `sell_spot` scheduling, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete custom-haul booking cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season who needs grain moved after harvest and must decide between an owned truck/operator, an elevator `scheduleHaul` delivery and a hired `hauling` crew. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads the 8-week quotes in `get_machinery_status`, checks the shared market's `contractorSource` (`npc_arena` or `seeded_regional_market`), scans 9 weeks ahead with `nextWeekWithCapacity`, books a real `fieldId` in phase M/A/E into a week with crew-days, accepts a rate at or above `ceil(rateCents/10)` per acre, and must correctly understand that this hire posts cost and crew-days but moves no grain — the actual delivery is a separate elevator/haul path. It honours or cancels the booking (+2/−3 standing, 25% penalty) and reconciles the locked cost against real tonnes delivered by whichever path truly moves them. It never credits a paid `hauling` booking with grain that was never delivered.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for custom hauling

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these custom-haul-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the service ID is exactly `hauling`, that `CONTRACTOR_SERVICES` carries its display name, 700¢/acre `BASE_RATE_CENTS`, `PEAK_WEEK = 31`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 60` and operation `haul`, and that `hireContractorToolEntry` plus `getContractorMarketToolEntry` expose it once with a complete schema. Check `get_machinery_status` publishes 8 weeks of quotes and `get_shared_market` exposes capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. Confirm `hire_contractor` is hidden when `externalLaborAllowed(state)` is false, and that the service is not aliased to elevator `scheduleHaul`.

2. **What it actually does versus what it only records.** The documentation must be honoured: verify a `hauling` hire changes only crew-day bookings and the expense ledger, not bin stock, inventory, receivables or field state. Check there is no hidden caller that silently moves grain on a haul booking, and that the agent is told the next enabling tool is the real elevator/haul delivery path. Flag a misleading implementation that charges 700–1750¢/acre while implying grain was delivered.

3. **Best and worst time to hire: seasonal capacity windows.** Peak week 31 with a 3-week Gaussian spread means post-harvest demand concentrates when everyone wants hauling; `contractorPoolCrewDays` seeds 60 base crew-days × 0.85–1.15 weekly, so the window can still fill. Too early means booking before grain is harvested and stored, paying for idle capacity; too late means grain in the field or wet holding with no delivery and a mounting quality clock. Verify the booked share is visible before committing, that the 9-week scan can find a workable slot, and that peak exhaustion returns `CONTRACTOR_UNAVAILABLE` rather than an invisible queue.

4. **Booking, lead time and capacity.** Verify `bookContractor` scans 9 weeks ahead through `nextWeekWithCapacity`, rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, and never lets a higher offer create capacity. Check `RangeError CONTRACTOR_UNAVAILABLE` at 0% remaining is specific and non-destructive, that a successful booking persists week/field/acres/service/locked cost, and that the recorded-only nature of the service is persisted with the booking rather than inferred by the caller.

5. **Pricing, rate curves and reputation.** Verify `contractorRate` and `contractorQuotedRateCents` implement 700 × (1 + 1.5 × bookedShare²) capped at `CONTRACTOR_RATE_CEILING_MULTIPLE` 2.5× (1750¢/acre), with quote `ceil(rateCents/10)` per acre and offered rate ≥ quote. Check `reputationAdjustedContractorCapacityPct` applies 0.8 + score/250 (0 → 0.8, 50 → 1.0, 100 → 1.2) to capacity only, that standing is read from persisted state, and that an agent cannot reduce freight or mint cash by overpaying for a recorded-only service.

6. **Quality of service and enabling-tool gates.** Verify the service does not bypass real haul gates: CDL-or-farm-exemption and axle limits, load weight, bin stock and buyer receiving windows remain enforced on the actual delivery path, not on the booking. Check the observation distinguishes "capacity booked" from "grain delivered" and names the next enabling tool, and that no caller-supplied delivery label converts a booking into inventory movement.

7. **Cancellation, penalties and failure modes.** Verify `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of locked cost, that cancelling party standing drops by 3, and that no grain, cash or crew-days are minted. Check specific failure paths: peak exhaustion, missing field, wrong phase, below-quote rate, external labour disallowed, and a harness-survivable `RangeError` with a clear rebooking path. Confirm a cancelled recorded-only hire never leaves a phantom delivery receivable.

8. **Interaction with fields, herds, machines and staff.** Verify the booking consumes a real `fieldId` and phase M/A/E but does not change that field's crop or soil state, and that hired haul crew-days substitute for an unavailable owned truck/operator without double-counting labour. Check livestock feed deliveries, bin drawdown and elevator receiving are touched only by the true delivery path, and that this service stays distinct from `trucking`, `combine_harvest`, `tiling` and `baling`.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at `ratePerAcre × acres`, that the separate delivery path posts its own freight/receivable once and never double-charges the hire, and that `scoreFarmRun` counts the expense and any real inventory change in NAV. Check +2 honouring is applied once and that the booking record, expense and any delivered grain survive the next tick and year boundary.

10. **Standing and reputation consequences.** Verify +2 for honouring and −3 for cancellation from `bookContractor`/`cancellationPenaltyCents`, that `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, and that 0/50/100 standing maps to 0.8/1.0/1.2 capacity. Check the score is persisted and surfaced in `buildObservation`/status so the agent can plan around a damaged relationship or a trusted provider.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, that the service is recorded-only, and whether external labour is allowed. Check alerts name the next action: wait for grain to be in store, rebook 9 weeks ahead, meet the quote, run the real delivery path, or cancel and pay the penalty — and that no hidden state is required to recover.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through quote, booking, penalty or honour, locked cost, real freight/delivery and NAV, then repeat to prove pool reseeding, standing and quote history persist. Prove guard paths fail safely (peak starvation, wrong phase, 0% capacity, cancellation, phantom delivery) and report technical support and economic viability separately; neither the 700¢ reference rate nor one seed establishes this service's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`, `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`, `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS`, `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` — that the 700¢ base, week-31 peak, 3-week spread and 60-crew-day pool are the values actually used.
- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`, `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare`, `src/farmbench/engine/commercial-helpers.ts#contractorRate`, `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` — that the seeded pool, Gaussian share and 2.5× ceiling drive the curve.
- `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` — that the 9-week scan, quote floor and 0% `CONTRACTOR_UNAVAILABLE` rejection are live and that no caller of `bookContractor` moves inventory.
- `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents`, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` — that 25%, −3 standing and the 0.8–1.2 factor are applied once and correctly.
- `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`, `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry`, `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the service is exposed once, provider-visible, with a complete schema distinct from elevator haul booking.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the recorded-only booking, expense and reputation survive the next tick and year boundary without inventing inventory.

## 5. Scope guardrails

Keep scope focused on the `hauling` service and the systems that make it work. Audit bins, grain, buyers, elevators, owned trucks/operators and CDL/axle rules only where a custom-haul hire directly depends on them (capacity, the separate real delivery path, settlement). This service is explicitly recorded only: prove the absence of a field effect rather than inventing one, and distinguish it from `trucking` and from elevator `scheduleHaul`. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/custom-hauling/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` is the exported test-weight authority for received grain.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/crop-quality.ts`
Resolved (verified in current source; do not re-report as open):
- Recorded-only future booking is resolved: hire-contractor.ts writes effectKind:"recorded_only" and coop-system.ts settles cost without grain movement.
- Productless immediate haul refuses with ENABLING_TOOL_REQUIRED naming schedule_delivery.
- The idempotent haul writer keys the received lot id and returns unchanged state on replay.
Remaining caveat: HL-01 (immediate haul moves grain bypassing gates while labelled recorded-only) remains High; no runtime probe was performed.
