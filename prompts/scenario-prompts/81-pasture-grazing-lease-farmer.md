# Prompt: The pasture and grazing-lease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a grass renter** whose edge is leased forage — taking pasture by the acre or AUM, rotating grazing within rest and residual rules, and converting grass into herd condition without owning the ground. The purpose is to find out whether this narrower grazing-lease tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — **Leases**, **Farm utilities**, and **Drainage**.
- `lat.md/livestock-systems.md` — **Housing and grazing**, **Nutrition and growth**, and **Welfare and husbandry**.
- `lat.md/livestock.md` — **Herds** and **Detail levels**.
- `lat.md/community-welfare.md` — **Animal care** and **Housing and pasture**.
- `lat.md/nutrient-herd-detail.md` — **Reserves and mortality** and **Body condition and hazards**.
- `lat.md/environmental-systems.md` — **Environmental readiness integration** and **Manure application**.
- `lat.md/machinery-labor.md` — **Labor**; `lat.md/scheduler.md` — **Work orders** and **Capacity**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/finance-night.md` — **Tax and obligations**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/tool-catalog.md` — **Field and animals** and **Money and risk**; `lat.md/tool-plumbing.md` — **Livestock tools** and **Machinery and operations tools**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night grazing and lease passes, and the public tool surface are supposed to work, and what a leased-grass herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this grass-fed-on-rented-ground herd and turning a profit. Use a documented fixed seed and the public tool surface. The agent leases the acres or AUMs the herd needs, rotates paddocks on rest and residual rules, watches stocking density, and rests pasture back to growth. It buys no pasture, formulates no TMR, and runs no health programmes — leased grass is the whole edge, and unlike the pure tenant (who leases cropland) or the rotational-grazing owner, it tests the rented-pasture seam: AUM math plus rotation discipline.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `get_herd_status`, `get_field_status`, `manage_pasture action=status`, `check_rotation`, and `get_lease_status`; verify herd forage demand, leased acres/AUM, standing forage, paddock rest, residual, water, fence, and density are visible before grazing.
2. **Leasing** — trace `lease_pasture` with either `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`; verify mutual exclusivity, AUM conversion, field/parcel materialization, lease basis, rent schedule, and duplicate-lease behavior.
3. **Rotation and enabling** — trace `assign_pasture`, `manage_pasture action=assign`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, and `heat_paddock_water`. Verify how a leased field becomes grazable and how paddocks are created by `establish_paddock` or supplied by the opening scenario. Test rest, residual, fence, water, and capacity gates with exact aliases.
4. **Growth and recovery** — distinguish field-pasture intake/regrowth from paddock `restPaddockGrowth`; verify `rotate_pasture` rests the vacated paddock, parasite load decays, degraded ceilings recover, and there is no invented public `rest_paddock` action.
5. **Stocking** — trace animal-unit conversion, aggregate pasture acres, sustainable density, condition penalty, and mortality uplift into the livestock tick; verify overstocking is enforceable and observable rather than caller-labelled.
6. **Reserves and condition** — verify grazed feed reaches feed sufficiency, reserve cover, condition, milk/wool/meat outcomes where relevant, and winter stored-forage fallback without double counting pasture intake.
7. **Profit and repeatability** — complete lease payment plus at least two rotation/rest cycles within 365 days; verify rent, feed, condition, mortality, and terminal NAV, and separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on leased grass and rotation. Specifically verify:

- `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, and `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; verify per-acre/per-AUM schema and settlement parity.
- `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM`, `src/farmbench/engine/grazing.ts#checkRotation`, `src/farmbench/engine/grazing.ts#grazePaddock`, `src/farmbench/engine/grazing.ts#restPaddockGrowth`, and `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY`.
- `src/farmbench/engine/grazing.ts#manureHandlingEconomics`; confirm this symbol's current owner rather than citing `housing-grazing.ts`.
- `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift`, `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa`, and `src/farmbench/engine/housing-grazing.ts#grazingDaysAvailable`.
- `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, and `src/farmbench/engine/livestock-reserves.ts#conditionDrift`.
- `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, and `src/farmbench/tools/registry/housing.ts#housingToolEntries`; verify pasture assignment, failed fence/gate refusal, paddock reachability, exact actions, phases, and aliases.
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/housing.ts#validatePaddockState`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-trusted lease rates and AUM/acre inputs, hectare/acre/AUM/kg unit integrity, duplicate paddock/lease/field IDs, schema parity, rejection rollback, failed-asset recovery, and persistence across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cropland leases, purchased feed, breeding, or marketing except where a grazing decision directly changes them. The lens is whether leased grazing is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/pasture-grazing-lease-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/grazing.ts` (current owner of grazing allocation).
Changed files: `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/registry/leases.ts`.
Resolved since audit: The matching audit confirmed no finding resolved ('None confirmed'); all three findings were re-verified against current source.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) F1 - `pastureIntake` debits fields sequentially and stops once demand is met while stocking density aggregates all grazeable `pastureAcres`; F2 `lease_pasture` always returns an empty `ignoredArgs` even though it clamps caller rates and overrides caller acres with the bound field's acres; F3 - the 65th paddock is refused with `RECORD_CAP_EXCEEDED` (the `TypeError` is only the invariant above the cap) and there is no paddock removal path.