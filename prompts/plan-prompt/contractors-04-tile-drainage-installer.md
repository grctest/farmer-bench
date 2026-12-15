# Prompt: The tile-drainage installer contractor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `tiling` custom-hire service ("Tile drainage installation")**. This is not a drainage-engineering strategy, a tillage-machine audit, a water-table simulation, or a whole-farm season. The question is whether this **one hireable service** is simulated end to end: its service ID and discovery, its seeded weekly pool of 12 base crew-days × 0.85–1.15, its seeded booking share Gaussian around peak week 38 with a 3-week spread, its rate curve of 12000¢/acre base × (1 + 1.5 × bookedShare²) capped at 30000¢/acre, its 8-week quote surface and 9-week-ahead booking scan, its reputation factor 0.8 + standing/250, its 25% cancellation penalty, and the fact that it is a **real field operation** — a `till` operation completed through `applyFieldOperationCompletion` whose drainage benefit must persist against storm blowouts and outlet maintenance. Everything about tile drainage installation that a benchmark farmer would need to reason about is in scope; everything that is not this service is out of scope except where it directly depends on a field, its soil, a machine, a worker or the weather.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — the custom-hire catalog, 12-crew-day pool, peak week 38, rate ceiling and the till operation.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work orders, `applyFieldOperationCompletion`, resource binding and Night activation.
- `lat.md/land-water.md` — drainage, field capacity, wilting point, trafficability, waterlogging and outlet behaviour.
- `lat.md/crop-operations.md`, `lat.md/weather.md` — tillage strategy and field plans, storm intensity, blowouts and repair windows.
- `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — the 8-week quotes, `contractor_expense`, cash settlement and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `hire_contractor`, `get_machinery_status`, `get_shared_market`, `till_field`, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete tile-drainage cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season who needs a waterlogged field drained and must decide whether to hire a tile installer rather than own the equipment. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads the 8-week quotes in `get_machinery_status`, checks the shared market's `contractorSource` (`npc_arena` or `seeded_regional_market`), scans 9 weeks ahead with `nextWeekWithCapacity`, books a real `fieldId` in phase M/A/E into a week with the scarce 12-crew-day pool, accepts a rate at or above `ceil(rateCents/10)` per acre, and must verify that the hire completes a real `till` operation through `applyFieldOperationCompletion` with a persisted drainage effect — not just an invoice. It watches for storm blowouts and outlet maintenance that can undo the benefit, honours or cancels the booking (+2/−3 standing, 25% penalty), and reconciles up to 30000¢/acre against years of improved trafficability. It never treats a booked tile job as instantly drained ground.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for tile drainage installation

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these tile-drainage-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the service ID is exactly `tiling`, that `CONTRACTOR_SERVICES` carries its display name, 12000¢/acre `BASE_RATE_CENTS`, `PEAK_WEEK = 38`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 12` and operation `till`, and that `hireContractorToolEntry` plus `getContractorMarketToolEntry` expose it once with a complete schema. Check `get_machinery_status` publishes 8 weeks of quotes and `get_shared_market` exposes capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. Confirm `hire_contractor` is hidden when `externalLaborAllowed(state)` is false.

2. **What it actually does versus what it only records.** Verify the hire completes a real `till` field operation through `applyFieldOperationCompletion`, that drainage/trafficability state on the named field changes, and that the effect is persisted rather than a booked-cost record with a claimed benefit. Distinguish crew-day booking, locked cost and the durable drainage state; flag a path that charges 12000–30000¢/acre while leaving soil water state untouched.

3. **Best and worst time to hire: seasonal capacity windows.** Peak week 38 with a 3-week Gaussian spread and only 12 base crew-days × 0.85–1.15 per week makes this the scarcest service; verify the agent can see booked share and that peak-week demand can exhaust capacity with `CONTRACTOR_UNAVAILABLE`. Too early means installing before the field need is confirmed and possibly disrupting a standing crop; too late means the field is untrafficable, the season's crop is already lost to waterlogging, and storms arrive before the outlet is ready. Verify the 9-week scan can find a workable off-peak slot.

4. **Booking, lead time and capacity.** Verify `bookContractor` scans 9 weeks ahead through `nextWeekWithCapacity`, rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, and never lets a higher offer create the scarce crew-days. Check `RangeError CONTRACTOR_UNAVAILABLE` at 0% remaining is specific and non-destructive, and that the booked week/field/acres/service/locked cost persist for the real `till` completion.

5. **Pricing, rate curves and reputation.** Verify `contractorRate` and `contractorQuotedRateCents` implement 12000 × (1 + 1.5 × bookedShare²) capped at `CONTRACTOR_RATE_CEILING_MULTIPLE` 2.5× (30000¢/acre), with quote `ceil(rateCents/10)` per acre and offered rate ≥ quote. Check `reputationAdjustedContractorCapacityPct` applies 0.8 + score/250 (0 → 0.8, 50 → 1.0, 100 → 1.2) to capacity only, standing read from persisted state, so price cannot buy scarce drainage capacity and overpaying cannot mint cash.

6. **Quality of service and enabling-tool gates.** Verify the drainage benefit is gated on a real, qualified `till` completion, not merely a paid booking: field trafficability and water state must change through the work order, and `till_field`-style enabling expectations must be respected. Check that storm blowouts and outlet maintenance are real follow-up states rather than cosmetic notices, and that a caller cannot declare the field drained by supplying a label at booking time.

7. **Cancellation, penalties and failure modes.** Verify `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of locked cost, that cancelling party standing drops by 3, and that no drainage effect, cash or crew-days are minted. Check specific failure paths: week-38 exhaustion, missing field, wrong phase, below-quote rate, external labour disallowed, storm blowout before completion, and a harness-survivable `RangeError` with a rebooking path.

8. **Interaction with fields, herds, machines and staff.** Verify the booking consumes a real `fieldId` and phase M/A/E, that `applyFieldOperationCompletion` changes only that field's soil/drainage state, and that hired crew-days substitute for an unavailable owned machine/operator without double-counting labour. Check no-till conservation rules and neighbouring fields/herds are respected where relevant, and that this service stays distinct from `till` custom hire, `combine_harvest` and `plant`.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at `ratePerAcre × acres`, that work-order completion does not charge a second time, and that `scoreFarmRun` counts the expense and any durable field-value change in NAV. Check +2 honouring is applied once and that the booking, drainage state, expense and reputation survive the next tick and the year boundary.

10. **Standing and reputation consequences.** Verify +2 for honouring and −3 for cancellation from `bookContractor`/`cancellationPenaltyCents`, that `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, and that 0/50/100 standing maps to 0.8/1.0/1.2 capacity. Check the score is persisted and surfaced in `buildObservation`/status so the agent can plan around a damaged relationship or a trusted installer.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, the field's drainage/trafficability state, blowout/outlet status and whether external labour is allowed. Check alerts name the next action: book 9 weeks ahead, meet the quote, complete the enabling `till` operation, repair a blowout, service the outlet, or cancel and pay the penalty.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through quote, booking, penalty or honour, locked cost, drainage outcome and NAV, then repeat to prove pool reseeding, standing and quote history persist and that the drainage effect endures. Prove guard paths fail safely (week-38 starvation, storm blowout, 0% capacity, wrong phase, cancellation) and report technical support and economic viability separately; neither the 12000¢ reference rate nor one seed establishes this service's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`, `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`, `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS`, `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` — that the 12000¢ base, week-38 peak, 3-week spread and 12-crew-day pool are the values actually used.
- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`, `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare`, `src/farmbench/engine/commercial-helpers.ts#contractorRate`, `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` — that the seeded pool, Gaussian share and 2.5× ceiling drive the curve.
- `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` — that the 9-week scan, quote floor and 0% `CONTRACTOR_UNAVAILABLE` rejection are live and that the booking reaches a real field completion.
- `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents`, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` — that 25%, −3 standing and the 0.8–1.2 factor are applied once and correctly.
- `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`, `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry`, `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the service is exposed once, provider-visible, with a complete schema distinct from the `till` custom service.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the drainage effect, expense and reputation survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the `tiling` service and the systems that make it work. Audit soil, drainage, weather, owned machines/operators and no-till rules only where a tile-installer hire directly depends on them (crew-days, the real `till` completion, storm blowouts, settlement). This service has a real field effect; do not treat it as recorded-only, and do not conflate it with `till`, `plant`, `drill` or `combine_harvest`. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/tile-drainage-installer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` is the exported storm blowout authority for tiled fields.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/agronomy-field-weather.ts`
Resolved (verified in current source; do not re-report as open):
- The durable drainage effect is resolved: contractorTileInstallEffect calls installTile and storm blowouts/outlet maintenance are live.
- The scarce pool and capacity gate is resolved: BASE_POOL_CREW_DAYS.tiling = 12, PEAK_WEEK.tiling = 38 and reputation is capped at physically free crew-days.
- Frozen/already-tiled refusal and Night +2/-3 are resolved.
Remaining caveat: no High or Critical finding is verified open; Medium items remain (missing immediate crew-day drawdown persistence, next-week hint above the physical pool cap at trusted standing), plus low-severity quote/peak drift; no runtime probe was performed.
