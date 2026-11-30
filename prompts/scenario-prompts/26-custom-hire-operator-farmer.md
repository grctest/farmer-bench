# Prompt: The custom-hire operator (selling field services)

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a custom-hire operator** whose business is selling field work and hauling services to neighbours rather than selling crops from owned acres. The purpose is to find out whether this narrower service enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/enterprise-economics.md` — Ancillary income, Upkeep, insurance, and lending.
- `lat.md/machinery-labor.md` — Machinery wear, Fuel and logistics, Inputs and upkeep, Acquisition and auctions, Contractor capacity, Shop, parts and preventive maintenance.
- `lat.md/community-welfare.md` — Community standing, Counterparty reputation; `lat.md/scheduler.md` — Capacity, Scheduling loop, Carry-over and resume.
- `lat.md/finance.md` — Ledger, Night settlement, Credit and debt; `lat.md/finance-night.md` — Tax and obligations, Lending and covenants.
- `lat.md/tool-catalog.md` — Markets and logistics, Machinery and labor, Money and risk; `lat.md/tool-plumbing.md` — Machinery and operations tools, System tool groups; `lat.md/tool-domains.md` — Registry groups, Schema fallbacks.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a custom-hire service business is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this service business and turning a profit. The agent buys/leases machinery, quotes and accepts neighbour custom-work offers, performs service work on neighbours' fields or its own small base, maintains equipment and fuel, protects standing/reputation, and records ancillary/custom-work income within caps and deadlines. It does not run livestock, bees, processing, or a crop marketing operation for its own grain. Do not invoke a live model provider without explicit operator authorization.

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

1. **Orientation** — `get_contractor_market` (`*`), `quote_custom_job` (`M/A/E`), `get_reputation` (`*`), `get_community` (`*`), `get_machinery_status` (`*`), and `get_profit_levers` (`*`): discover published neighbour offers, owner-hour requirements, deadlines, regional contractor capacity, fleet state, and standing without inventing demand.
2. **Capital** — `buy_machine`/`lease_machine` (`M/A/E`), `refuel` (`M/A/E`), `schedule_maintenance` (`E`), `repair_machine` (`M/A/E`), and `manage_shop` (`M/A/E`, `due`/`order`/`open`/`complete`/`status`). Verify acquisition lead times, financing, fuel delivery/reserves, parts/bay gates, downtime, and whether maintenance actually executes at Night.
3. **Booking** — sell services through `quote_custom_job` then `accept_custom_job` (`M/A/E`); compare `post_custom_offer` and `record_ancillary_income` (`M/A/E`) as distinct published-offer/compatibility paths. Use `hire_contractor` (`M/A/E`) only when buying contractor capacity, including `startDay`/`bookOnly`, and `cancel_contractor_booking` (`M/A/E`) for locked bookings. Verify offer idempotency, capacity, cancellation terms, and that revenue acceptance is not mistaken for completed field work.
4. **Delivery** — trace what accepted jobs and contractor work orders actually execute: field effects, qualified resources, machine/fuel/wear postings, timeliness, and Night callers. Distinguish immediate `hire_contractor` use from future scheduled bookings and from `accept_custom_job`, which may settle revenue without a production order; do not assume a helper has a live Night caller.
5. **Revenue** — trace published rate × units, owner-hour conflicts, phase/season caps, direct costs, late/failed liability, and one balanced ledger/NAV posting for `accept_custom_job` and `record_ancillary_income`. Verify caller rate/unit/client marks cannot create revenue, capped or loss-making jobs still reconcile, and duplicate acceptance cannot pay twice.
6. **Standing** — compare `get_reputation`/`get_community` before and after timely, late, failed, and cancelled work. Trace `adjustReputation`, neighbour standing, contractor price/terms, and future quotes across `accept_custom_job`, `record_ancillary_income`, `hire_contractor`, and `cancel_contractor_booking`; identify any path that charges a penalty without the corresponding durable standing effect.
7. **Profit** — determine whether the recorded 365-day service year repays machinery, fuel, upkeep, travel, labour, cancellations, and late liabilities within ancillary caps. Separate technical support from persona economics, repeat a second job cycle, and verify terminal ledger, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/shop.ts#shopToolEntries`, and `src/farmbench/tools/registry/community.ts#communityToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Published custom-work economics: `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`, `src/farmbench/engine/custom-job-market.ts#quoteCustomJob`, `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`, and `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`; verify neighbour-authored terms, unconditional hour checks, per-offer idempotency, caps, liability, and ledger/NAV settlement.
- Ancillary compatibility path: `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`, `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`, `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`, `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`, and `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents`; compare its state and posting semantics with `acceptCustomJob` rather than assuming parity.
- Contractor capacity and settlement: `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents`, and `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`. Search all callers of the last helper and of `contractor_booking` scheduled items; prove whether future bookings charge, execute, defer, or expire.
- Fleet and shop execution: `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, and `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; follow Night service, repair readiness, fuel delivery, real slots, and paused-order recovery.
- Standing and observation: `src/farmbench/engine/reputation.ts#adjustReputation`, `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `src/farmbench/engine/reputation.ts#reputationTermsMultiplier`, `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit`, and `src/farmbench/engine/finance.ts#recordCustomWorkSale`; search live callers, then verify `src/farmbench/engine/observe.ts#buildObservation` exposes offers, deadlines, and standing changes.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop/livestock production depth except where a custom job requires a field or a machine.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/custom-hire-operator-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
Resolved since audit: F26-01 (High) is fixed - `customJobFieldEffect` now keeps the ordered operation (`custom_harvest` -> `combine_harvest`) instead of replacing it with `till`.
Still open (Low): F26-02 - `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry.
