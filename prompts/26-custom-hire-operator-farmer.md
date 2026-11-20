# Prompt: The custom-hire operator (selling field services)

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a custom-hire operator** whose business is selling field work and hauling services to neighbours rather than selling crops from owned acres. The purpose is to find out whether this narrower service enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — Ancillary income (`customWorkMarginCents`, `customWorkLateLiabilityCents`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`).
- `lat.md/machinery-labor.md` — Contractor capacity, Acquisition and auctions, Machinery wear/fuel, Fuel and logistics.
- `lat.md/community-welfare.md` — Neighbour standing, counterparty reputation; `lat.md/scheduler.md` — capacity and work orders.
- `lat.md/finance.md` — ledger and payables; `lat.md/tool-catalog.md` — machinery/markets/community tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a custom-hire service business is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this service business and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys/leases machinery, quotes and books custom jobs via contractor tools, performs hires on neighbours' fields or its own small base, maintains equipment and fuel, protects standing/reputation, and records ancillary/custom-work income within caps and deadlines. It does not run livestock, bees, processing, or a crop marketing operation for its own grain.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_contractor_rate`, `get_community`, `get_reputation`, `get_machinery_status`, `get_profit_levers`.
2. **Capital** — `buy_machine`/`lease_machine`, fuel tank and bulk buys, `schedule_maintenance`, `manage_shop` parts and repair jobs.
3. **Booking** — `hire_contractor`/contractor tools used in reverse: `bookContractor`, quoted rate, crew-day capacity, `cancel_contractor_booking` penalties, standing-adjusted capacity.
4. **Delivery** — scheduled work on fields, fuel/wear ledger postings, `get_action_capacity`, quality/timeliness effects.
5. **Revenue** — `record_ancillary_income` for custom work, `customWorkMarginCents`, phase caps, `ownerHourConflict`, dominance guard, `customWorkLateLiabilityCents` for misses.
6. **Standing** — neighbour standing and counterparty reputation effects on future quotes; `get_reputation`.
7. **Profit** — does a fixed-seed 365-day custom-hire year pay back machinery, fuel, and upkeep within the ancillary caps?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/contractor-capacity.ts` (`bookContractor`, `contractorPoolCrewDays`, `contractorQuotedRateCents`, `applyContractorBookings`, `cancellationPenaltyCents`, `reputationAdjustedContractorCapacityPct`), `src/farmbench/tools/registry/machinery.ts#hire_contractor`/`cancel_contractor_booking`, `src/farmbench/tools/registry/markets.ts#get_contractor_rate`.
- `src/farmbench/engine/ancillary-income.ts` (`ancillaryIncomeCents`, `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`, `customWorkMarginCents`, `customWorkLateLiabilityCents`), `src/farmbench/tools/registry/finance.ts#record_ancillary_income`.
- `src/farmbench/engine/machinery.ts`/`machinery-system.ts`, `src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/shop.ts`, `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`, `schedule_maintenance`), `registry/shop.ts#manage_shop`.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/engine/reputation.ts#adjustReputation`, `src/farmbench/tools/registry/community.ts`, `src/farmbench/engine/scheduler/capacity.ts`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/runner/dispatcher.ts#availableToolsForState` — quotes, capacity, and deadlines visible to the agent.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop/livestock production depth except where a custom job requires a field or a machine.

## 6. Deliverables

Create a new folder named `agent-readiness/custom-hire-operator-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
