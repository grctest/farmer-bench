# Prompt: The custom tillage contractor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `till` custom-hire service ("Custom tillage")**. This is not a conservation-tillage strategy, a tractor-machine audit, a residue-management plan, or a whole-farm season. The question is whether this **one hireable service** is simulated end to end: its service ID and discovery, its seeded weekly pool of 30 base crew-days × 0.85–1.15, its seeded booking share Gaussian around peak week 5 with a 3-week spread, its rate curve of 2500¢/acre base × (1 + 1.5 × bookedShare²) capped at 6250¢/acre, its 8-week quote surface and 9-week-ahead booking scan, its reputation factor 0.8 + standing/250, its 25% cancellation penalty, and the fact that it is a **real field operation** — a `till` operation completed through `applyFieldOperationCompletion` — while a no-till field must refuse it rather than silently accept a paid booking. Everything about custom tillage that a benchmark farmer would need to reason about is in scope; everything that is not this service is out of scope except where it directly depends on a field, its residue and soil, a machine, a worker or the weather.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — the custom-hire catalog, 30-crew-day pool, peak week 5, rate ceiling and the `till` operation.
- `lat.md/scheduler.md`, `lat.md/simulation.md` — work orders, `applyFieldOperationCompletion`, resource binding and Night activation.
- `lat.md/crops.md`, `lat.md/crop-operations.md` — tillage strategy and field plans, residue and mulch credit, seedbed preparation.
- `lat.md/land-water.md`, `lat.md/weather.md` — trafficability, compaction, erosion risk and wet/frozen field gates.
- `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md` — the 8-week quotes, `contractor_expense`, cash settlement and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — `hire_contractor`, `get_machinery_status`, `get_shared_market`, `start_work_order` (operation `till`), `set_tillage_system`, schemas and fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete custom-tillage cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season who needs a seedbed prepared before planting and must decide whether to hire a tillage crew rather than own a tractor and implement. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this service works. The agent reads the 8-week quotes in `get_machinery_status`, checks the shared market's `contractorSource` (`npc_arena` or `seeded_regional_market`), scans 9 weeks ahead with `nextWeekWithCapacity`, books a real `fieldId` in phase M/A/E into a week with crew-days, accepts a rate at or above `ceil(rateCents/10)` per acre, and must verify the hire completes a real `till` operation through `applyFieldOperationCompletion` that changes residue and soil state. It must also respect no-till fields that refuse the operation, trafficability and weather gates, honour or cancel the booking (+2/−3 standing, 25% penalty), and reconcile 2500–6250¢/acre against a seedbed that is actually fit to plant. It never treats a paid till booking as work done on a frozen, untrafficable or no-till field.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for custom tillage

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these custom-tillage-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and how the agent discovers it.** Verify the service ID is exactly `till`, that `CONTRACTOR_SERVICES` carries its display name, 2500¢/acre `BASE_RATE_CENTS`, `PEAK_WEEK = 5`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 30` and operation `till`, and that `hireContractorToolEntry` plus `getContractorMarketToolEntry` expose it once with a complete schema. Check `get_machinery_status` publishes 8 weeks of quotes and `get_shared_market` exposes capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. Confirm `hire_contractor` is hidden when `externalLaborAllowed(state)` is false and that `till` is distinct from `tiling` drainage installation.

2. **What it actually does versus what it only records.** Verify the hire completes a real `till` field operation through `applyFieldOperationCompletion` that changes residue, seedbed and soil state on the named field, and that the effect persists rather than being a booked-cost record. Distinguish crew-day booking, locked cost and durable field state; flag a path that charges 2500–6250¢/acre while leaving the field unchanged.

3. **Best and worst time to hire: seasonal capacity windows.** Peak week 5 with a 3-week Gaussian spread and 30 base crew-days × 0.85–1.15 weekly makes spring a contested window; verify the agent can see booked share and that peak exhaustion returns `CONTRACTOR_UNAVAILABLE`. Too early means working wet or frozen ground and compaction; too late means planting is delayed past its yield-optimal window. Verify the 9-week scan can find a trafficable slot with capacity and that price cannot buy capacity the pool does not have.

4. **Booking, lead time and capacity.** Verify `bookContractor` scans 9 weeks ahead through `nextWeekWithCapacity`, rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, and never lets a higher offer create crew-days. Check `RangeError CONTRACTOR_UNAVAILABLE` at 0% remaining is specific and non-destructive, and that the booked week/field/acres/service/locked cost persist for the real `till` completion.

5. **Pricing, rate curves and reputation.** Verify `contractorRate` and `contractorQuotedRateCents` implement 2500 × (1 + 1.5 × bookedShare²) capped at `CONTRACTOR_RATE_CEILING_MULTIPLE` 2.5× (6250¢/acre), with quote `ceil(rateCents/10)` per acre and offered rate ≥ quote. Check `reputationAdjustedContractorCapacityPct` applies 0.8 + score/250 (0 → 0.8, 50 → 1.0, 100 → 1.2) to capacity only, standing read from persisted state, so overpaying neither buys capacity nor mints cash.

6. **Quality of service and enabling-tool gates.** Verify the no-till refusal is real: a field under a no-till plan must reject the hire or the `till` work order specifically, not silently accept a paid booking. Check trafficability, wet/frozen ground and residue/mulch-credit consequences remain live through `applyFieldOperationCompletion`, that the observation names the next enabling tool, and that a caller-supplied field label cannot override persisted no-till state.

7. **Cancellation, penalties and failure modes.** Verify `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of locked cost, that cancelling party standing drops by 3, and that no field effect, cash or crew-days are minted. Check specific failure paths: peak exhaustion, no-till refusal, untrafficable field, missing field, wrong phase, below-quote rate, external labour disallowed, and a harness-survivable `RangeError` with a rebooking path.

8. **Interaction with fields, herds, machines and staff.** Verify the booking consumes a real `fieldId` and phase M/A/E and that `applyFieldOperationCompletion` changes only that field's residue/soil state. Check hired crew-days substitute for an unavailable owned tractor/operator without double-counting labour, that conservation and neighbouring-field rules are respected, and that this service stays distinct from `tiling`, `plant`, `drill` and `combine_harvest`.

9. **Settlement and ledger/NAV.** Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at `ratePerAcre × acres`, that work-order completion does not charge a second time, and that `scoreFarmRun` counts the expense and any durable field-state change in NAV. Check +2 honouring is applied once and that the booking, tillage effect, expense and reputation survive the next tick and year boundary.

10. **Standing and reputation consequences.** Verify +2 for honouring and −3 for cancellation from `bookContractor`/`cancellationPenaltyCents`, that `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, and that 0/50/100 standing maps to 0.8/1.0/1.2 capacity. Check the score is persisted and surfaced in `buildObservation`/status so the agent can plan around a damaged relationship or a trusted contractor.

11. **Observation and the next enabling tool.** Verify `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, no-till/trafficability state, residue and whether external labour is allowed. Check alerts name the next action: rebook 9 weeks ahead, meet the quote, complete the `till` work order, change the field plan, or cancel and pay the penalty.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season through quote, booking, penalty or honour, locked cost, field-state outcome and NAV, then repeat to prove pool reseeding, standing and quote history persist and that the tillage effect endures. Prove guard paths fail safely (peak starvation, no-till refusal, wet field, 0% capacity, wrong phase, cancellation) and report technical support and economic viability separately; neither the 2500¢ reference rate nor one seed establishes this service's profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`, `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`, `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS`, `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` — that the 2500¢ base, week-5 peak, 3-week spread and 30-crew-day pool are the values actually used.
- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`, `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare`, `src/farmbench/engine/commercial-helpers.ts#contractorRate`, `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` — that the seeded pool, Gaussian share and 2.5× ceiling drive the curve.
- `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` — that the 9-week scan, quote floor and 0% `CONTRACTOR_UNAVAILABLE` rejection are live and that the booking reaches a real field completion that refuses no-till fields.
- `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents`, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` — that 25%, −3 standing and the 0.8–1.2 factor are applied once and correctly.
- `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`, `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry`, `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that the service is exposed once, provider-visible, with a complete schema distinct from `tiling`.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the tillage effect, expense and reputation survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the `till` service and the systems that make it work. Audit residue, soil, no-till plans, weather, owned tractors/operators and planting windows only where a custom-tillage hire directly depends on them (crew-days, the real `till` completion, no-till refusal, settlement). This service has a real field effect; do not treat it as recorded-only, and do not conflate it with `tiling` drainage installation, `plant`, `drill` or `combine_harvest`. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/custom-tillage/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` is the exported work-window operation authority.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/work-windows.ts`
Resolved (verified in current source; do not re-report as open):
- Engine and tool labels are resolved: contractor-capacity.ts and machinery.ts agree on Custom tillage/planting/drilling.
- H-01 availability gating and the Night +2/-3 protocol are resolved in current source.
Remaining caveat: immediate hires still never persist crew-day drawdown (High); C-04/TL-09 is documentation-only: lat.md still publishes peak week 6 for till while contractor-capacity.ts owns 5; no runtime probe was performed.
