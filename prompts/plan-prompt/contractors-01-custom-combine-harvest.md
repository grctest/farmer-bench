# Prompt: The custom-combine harvest contractor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `combine_harvest` custom-hire service ("Custom combine harvest")**. This is not a harvest-window strategy, a combine-machine audit, a grain-marketing persona, or a whole-farm season. The question is whether this **one hireable service** is simulated end to end: its service ID and discovery, its seeded weekly pool of 24 base crew-days × 0.85–1.15, its seeded booking share Gaussian around peak week 30 with a 3-week spread, its rate curve of 3500¢/acre base × (1 + 1.5 × bookedShare²) capped at 8750¢/acre, its 8-week quote surface, its 8-week-ahead booking scan, its reputation factor 0.8 + standing/250, its 25% cancellation penalty, the requirement that the hired crew only settle a real harvest when `cropStand.stage === 'mature'` through a synthetic `WO-CONTRACTOR-HARVEST` reaching `applyCropWorkOrderCompletion`, and the +2/−3 reputation protocol. Everything about custom combine harvest that a benchmark farmer would need to reason about is in scope; everything that is not this service is out of scope except where it directly depends on a field, a crop stand, a machine, a worker or a buyer.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — the custom-hire service catalog, crew-day pools, peak weeks, rate ceilings and the contractor fallback to owned machines.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work orders, `WO-CONTRACTOR-HARVEST`, resource binding, the maturity gate and Night activation.
- `lat.md/crop-operations.md`, `lat.md/crops.md` — harvest readiness (`cropStand.stage === 'mature'`), header matching, combine settings, grain quality and moisture.
- `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — the 8-week market quotes, `contractor_expense`, cash settlement and NAV.
- `lat.md/community-welfare.md#Counterparty reputation`,  — counterparty standing, +2 honouring / −3 cancellation and external-labour permission.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `hire_contractor`, `get_machinery_status`, `get_shared_market`, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete custom-hire harvest cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season (one crop year, week 30 falling in March) who owns no adequate combine and must hire `combine_harvest` to bring a mature crop off the field. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads the 8-week quotes in `get_machinery_status`, checks the shared market's `contractorSource` (`npc_arena` or `seeded_regional_market`), scans 8 weeks ahead with `nextWeekWithCapacityFor`, books a real `fieldId` in phase M/A/E during a capacity window, accepts a rate at or above the quoted `ceil(rateCents/10)` per acre, waits for the stand to reach `mature`, confirms the enabling tool and settlement path, honours or cancels the booking, and reconciles the locked cost against the grain actually delivered. It does not treat price as a way to buy capacity, and it does not confuse this service with owning a combine or with elevator haul booking.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for custom combine harvest

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these custom-combine-harvest-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the service ID is exactly `combine_harvest`, that `CONTRACTOR_SERVICES` carries its display name, 3500¢/acre `BASE_RATE_CENTS`, `PEAK_WEEK = 30`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 24` and operation `harvest`, and that `hireContractorToolEntry` plus `getContractorMarketToolEntry` expose it once with a complete schema. Check `get_machinery_status` publishes 8 weeks of quotes and that `get_shared_market` exposes capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. Confirm `hire_contractor` is hidden when `externalLaborAllowed(state)` is false, so discovery and booking agree rather than advertising an unusable service.

2. **What it actually does versus what it only records.** The hire must be more than a ledger line: verify the synthetic `WO-CONTRACTOR-HARVEST` reaches `applyCropWorkOrderCompletion` only when `cropStand.stage === 'mature'`, that the work order binds real crew-days and an actual harvest operation, and that a non-mature stand is refused rather than silently settled. Distinguish the booked crew-day record, the locked cost and the real grain/tonnage outcome; flag any path where paying 3500¢–8750¢/acre produces only a notice while the standing crop remains unharvested.

3. **Best and worst time to hire: seasonal capacity windows.** Peak week 30 with a 3-week Gaussian spread means demand is highest precisely when every farm wants a combine, so `contractorPoolCrewDays` (24 base × 0.85–1.15 each week) can starve at the harvest peak regardless of price. Verify the agent can see the booked share before week 30, that an early booking into a low-share week gives real capacity, and that a late booking at peak either finds remaining capacity or fails with `CONTRACTOR_UNAVAILABLE` rather than an invisible queue. Too early means cutting a green, high-moisture stand; too late means lodging, shatter and weather loss, so the maturity gate and the capacity window must be reconciled in the same decision.

4. **Booking, lead time and capacity.** Verify `bookContractor` scans 8 weeks ahead through `nextWeekWithCapacityFor`, rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, and never lets an offered rate buy capacity that the seeded pool does not have. Check `RangeError CONTRACTOR_UNAVAILABLE` fires at 0% remaining and is non-destructive, and that a successful booking persists the week, acreage, service ID and locked cost for later settlement. Confirm reputation does not fabricate crew-days where the physical pool is empty.

5. **Pricing, rate curves and reputation.** Verify `contractorRate` and `contractorQuotedRateCents` implement 3500 × (1 + 1.5 × bookedShare²), capped at `CONTRACTOR_RATE_CEILING_MULTIPLE` 2.5× (8750¢/acre), and that quoted per-acre is `ceil(rateCents/10)` with the offered rate required to be ≥ the quote. Check `reputationAdjustedContractorCapacityPct` applies 0.8 + score/250 (standing 0 → 0.8, 50 → 1.0, 100 → 1.2) to capacity, not to price, so a trusted farm gains access but cannot mint cash by overpaying, and that both parties' standing resolve from persisted state rather than caller labels.

6. **Quality of service and enabling-tool gates.** Hiring a combine does not bypass harvest quality: verify header-to-crop compatibility, combine setting windows, moisture and grade checks remain live inside `applyCropWorkOrderCompletion` for the synthetic work order, and that the observation names the next enabling tool when the stand is not yet mature. Check the hired operation is reported with the same loss/dock math an owned combine would face, and that a caller cannot declare a perfect harvest by supplying a quality label at booking time.

7. **Cancellation, penalties and failure modes.** Verify `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of the locked cost on cancellation, that −3 reputation is applied to the cancelling party, and that no grain, cash or crew-days are minted. Check guard paths fail specifically: unavailable week, missing field, wrong phase, below-quote rate, no mature stand, external labour disallowed, and harness-survivable `RangeError` handling with a clear retry or rebooking path.

8. **Interaction with fields, herds, machines and staff.** Verify the booking consumes a real `fieldId` and phase M/A/E, that harvest settlement changes the crop stand and inventory on that field only, that a compatible header and machine state are honoured if the service supplies them, and that crew-days substitute for unavailable operator capacity without double-counting owned labour. Confirm nearby herds, hives and fields are not spuriously damaged by a harvest booking, and that the service stays distinct from owned-machine and operator work orders.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at the locked `ratePerAcre × acres`, that no second charge is posted at work-order completion, and that `scoreFarmRun` counts the expense and any delivered grain in NAV. Check the reputation +2 on honouring is applied once and that the receivable/inventory side of the delivered crop survives the next tick and the year boundary rather than vanishing with the booking record.

10. **Standing and reputation consequences.** Verify the counterparty reputation score updates from `bookContractor` honouring (+2) and `cancellationPenaltyCents` cancellation (−3), that `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, and that a blacklisted (0) or trusted (100) standing has the documented 0.8–1.2 capacity effect. Check the score is persisted and surfaced in `buildObservation`/status so the agent can plan around a damaged relationship.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the service's 8-week quotes, booked share, remaining crew-days, the booked week and field, the locked cost, the maturity state of the stand and whether external labour is allowed, and that alerts name the exact gate that closed. Check the agent can see what to do next: wait for maturity, rebook 8 weeks ahead, raise the offer to the quote, switch to an owned combine, or accept the penalty.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day harvest through quote, booking, penalty or honour, locked cost, grain delivered and NAV, then repeat in a second season to prove pool reseeding, standing and quote history are durable. Prove guard paths fail safely (peak starvation, immature stand, 0% capacity, wrong phase, cancellation) and report technical support and economic viability separately; neither the 3500¢ reference rate nor one seed establishes this service's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`, `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`, `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS`, `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` — that the 3500¢ base, week-30 peak, 3-week spread and 24-crew-day pool are the values actually used.
- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`, `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare`, `src/farmbench/engine/commercial-helpers.ts#contractorRate`, `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` — that the seeded 0.85–1.15 pool, Gaussian share and 2.5× ceiling drive the curve.
- `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` — that the 8-week scan, quote floor and 0% `CONTRACTOR_UNAVAILABLE` rejection are live.
- `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents`, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` — that 25%, −3 standing and the 0.8–1.2 factor are applied once and correctly.
- `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`, `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry`, `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the service is exposed once, provider-visible, with a complete schema and no shadow registration.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the booking, harvest settlement, expense and reputation survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the `combine_harvest` service and the systems that make it work. Audit crops, fields, owned combines, headers, operators, buyers and the elevator only where a custom-hire harvest directly depends on them (maturity, acreage, capacity, settlement). Custom hire is capacity and a possible real harvest loop, not an owned-machine or operator management simulation; do not conflate it with `hauling`, `trucking`, `till`, `plant` or `drill`. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/custom-combine-harvest/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`
Resolved (verified in current source; do not re-report as open):
- The synthetic maturity gate and real completion are resolved: hire-contractor.ts builds WO-CONTRACTOR-HARVEST to applyCropWorkOrderCompletion only for mature stands.
- Night +2/-3 and expiry forfeiture are resolved: coop-system.ts applies honour/forfeit exactly once with idempotency keys.
- The compact observation contractor slice is resolved: observe-views.ts publishes quotes, bookings, score and enabling tools.
Remaining caveat: CH-01 (pay-without-harvest when the crops catalog is absent) and CH-OBSSEED (hardcoded observation seed) remain open; a booked harvest settled at Night still passes no grain-handling catalog into `applyCropWorkOrderCompletion`, so it can diverge from an immediate hire; no runtime probe was performed.
