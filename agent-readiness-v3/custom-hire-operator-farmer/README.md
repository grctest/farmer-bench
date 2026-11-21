# Agent readiness review v3 — the custom-hire operator (selling field services)

This folder re-audits whether an AI agent running **one narrow production enterprise** — a custom-hire / field-services business that sells tillage, planting, spraying, harvest and hauling work to neighbours instead of selling crops from owned acres — can complete a 365-day season end-to-end through FarmBench's public tool surface. It is a fresh re-derivation against the current source tree, not a copy of the v1 (`agent-readiness/`) or v2 (`agent-readiness-v2/`) audits. Intent comes from the non-test `lat.md/` graph plus the root `README.md`; every claim below is re-verified against current source and fixed-seed dispatcher probes. No live model provider was used.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry and dispatcher across all seven stages in the prompt (orientation, capital, booking, delivery, revenue, standing, profit); contractor capacity and quotes; machinery acquisition, fuel, maintenance and shop; ancillary/custom-work settlement with caps, dominance, owner hours, margin and late liability; neighbour standing and counterparty reputation; and fixed-seed profitability evidence.
- **Out of scope:** crop/livestock production depth except where a custom job needs a field or a machine; the farmer's home life and post-death succession.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), concentrating on `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/community-welfare.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, and `lat.md/tool-catalog.md`.
2. Read the v1 and v2 audit folders for reference only; re-derived every finding from current source with fresh line citations.
3. Adopted an agent's perspective: `createRun({ seed: '1' })` → `createSession` → `invokeTool` directly (Bun at `/workspace/.tools/bun`, workdir `/workspace/farmer-bench`), **no live model provider**. Probes covered: tool exposure; contractor quotes/capacity; post_offer → record_ancillary_income (under-cap, over-cap cumulative, dominance, late-with-client, unknown-client); hire_contractor immediate/booked/cancel with fuel/wear assertions; share_equipment; owner-hour edge cases; and opening-state capital/capacity. Full-season clock is 1,460 ticks / 365 days.
4. Traced every stage in the prompt's section 3 and verified each named source file in section 4 (line numbers/symbols below were read, not copied from v2).

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` against the current tree.

## Bottom line (fresh)

**Mostly agent-ready at the transaction level; the service business is now mechanically settled, but its demand side and season evidence are still absent.**

What now works (all verified on seed 1):
- **Revenue settles honestly and within caps.** `post_custom_offer` writes a real offer/licence seam; `record_ancillary_income` validates offers, enforces a cumulative per-phase cap (6,000¢ morning / 9,000¢ afternoon / 4,500¢ evening), posts a balanced ledger entry and always returns `OK` — including capped and loss-making jobs (`src/farmbench/tools/registry/finance.ts#post_custom_offer`:1759, `#record_ancillary_income`:1812). Probes: 8,000¢ gross recorded 6,000¢ then 1,000¢ across two phases; a loss posted −3,000¢ cash with `OK`.
- **The post-v2 money gaps are closed:** late work now charges `customWorkLateLiabilityCents` (probe: 2,200¢ `losses` posting on a 4,000¢ job, net 1,800¢), the dominance guard blocks income once a phase cap is exhausted and emits a notice, owner-hour conflict / margin helpers are wired, and `clientId` must be a real neighbour (`UNKNOWN_NEIGHBOUR` for a bogus id).
- **Contractor capacity is now visible and state-dependent.** `get_contractor_market`, `get_machinery_status` and `get_competitors` expose seeded quotes; `getCounterpartyReputation(state,'contractor')` and previously booked crew-days feed `bookContractor` via `contractorContext`, so a second booking saw capacity fall 39%→33% and its quoted rate rise. Bookings are real payables and never collide after cancellation.
- **Delivery and capital post real state.** An immediate `till` hire posted 4,800¢ fuel, 8 wear hours and moved machine condition 65→64.6; `spraying`/`plant` immediate use now returns `ENABLING_TOOL_REQUIRED`. `buy_machine`, `refuel` (bulk discount), `schedule_maintenance` (Evening-only) and `manage_shop` mutate real state. `share_equipment direction=lend` now credits `custom_work` (+3,000¢).
- **Cancellation is consistent at 25%** across the engine and both tool paths (`src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT`:71), and `get_profit_levers` now lists `custom_work` and `custom_capacity`.

What still breaks or limits this persona:
- **No neighbour demand and no sell-side counterparty flow.** `post_custom_offer` lets the agent self-author rate/units; with an empty offer table, `record_ancillary_income` still accepts caller-supplied rate/units. There is no `quote_custom_job` / `accept_custom_job`, so "use contractor tools in reverse" is still not implemented (F2/F9, partially fixed plumbing only).
- **Owner-hour conflict is opt-in.** Omitting `ownerHours` (with `offFarmHours=0` and an available owner) skips the guard entirely: a caller can settle `rateCents:1000, units:8` (8,000¢ gross) with no capacity check (NEW-1, High).
- **Standing does not reach future quotes.** Late work docks a raw `clientId` reputation key and leaves neighbour standing unchanged; community actions use `neighbour:<id>`, and the `contractor` counterparty score that actually scales capacity is never touched by any custom-hire action (NEW-3, Medium).
- **No season evidence.** The `custom_hire_year` driver is a no-op coverage probe (`get_financial_report` only), there is no service-operator opening (canonical start still gifts 10 machines and $100k), no custom-hire reference artifact exists, and the only 365-day reference remains unprofitable on all three seeds (seed 1 −5,634,594¢) (F13/F18).
- **Read/book quote mismatch and stale metadata.** `get_contractor_market` reports raw quotes while the booking path applies reputation/bookings (NEW-2); `ancillary-income.ts:1` still carries the `@intentional-unwired` marker after the helpers were wired (NEW-4); the `record_ancillary_income` description still promises `NO_OFFER` that the handler does not enforce without posted offers (NEW-5).

"Pay back machinery, fuel and upkeep within the ancillary caps" cannot be demonstrated from the shipped surface.

## Findings at a glance

Status: **FIXED** = re-derived from current code and verified by probe; **PARTIAL** = plumbing fixed but economically incomplete; **still-open** = defect present; **NEW** = surfaced in this pass. Severity: **Critical** = revenue never settles or enterprise not modelled; **High** = core economics or agent-facing information wrong; **Medium** = localised wiring/UX defect; **Low** = calibration, trap, stale metadata, or missing evidence.

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| F1 | Critical | FIXED | Capped ancillary jobs post real cash and return OK; no batch rollback. |
| F2 | Critical | PARTIAL | `post_custom_offer` creates a real offer seam, but no seeded demand, no accept/quote tool, self-report path remains when no offers exist. |
| F3a/F3b | High | FIXED | Cumulative per-phase cap verified; dominance guard now blocks further income and emits a notice. |
| F4 | High | FIXED | `customWorkLateLiabilityCents` wired; late job posted a 2,200¢ `losses` charge. |
| F5 | High | FIXED | `get_contractor_market`, quote-rich `get_machinery_status`, `get_competitors` and observation contractor block expose capacity. |
| F6 | High | FIXED | `bookedCrewDays` and contractor reputation feed `bookContractor`; capacity drawdown observed. |
| F7 | Medium | FIXED | `share_equipment direction=lend` credits `custom_work` (+3,000¢ probe). |
| F8 | Medium | FIXED | Contractor `till` posts fuel and wear and advances engine hours/condition. |
| F9 | Medium | still-open | No sell-side accept/quote counterparty; "reverse contractor tools" not implemented. |
| F10 | Medium | FIXED | `get_profit_levers` lists `custom_work` and `custom_capacity`. |
| F11 | Medium | FIXED | Immediate `spraying`/`plant`/`drill` now `ENABLING_TOOL_REQUIRED`; `till`/harvest settle real field effects. |
| F12 | Low | PARTIAL | Owner-hour/margin helpers wired, but the hour guard is skippable by omitting `ownerHours` (see NEW-1). |
| F13 | Low | still-open | Canonical opening gifts 10 machines; no service-operator opening. |
| F14 | Medium | FIXED | Late/failed work requires a real neighbour id (`UNKNOWN_NEIGHBOUR` verified). |
| F15/F16 | Low | FIXED | Negative-margin jobs post the real loss and return OK; no 3-strike lock. |
| F17 | Medium | FIXED | Cancellation unified at 25% across engine and tools. |
| F18 | Medium | still-open | `custom_hire_year` driver is a no-op probe; no custom-hire baseline; reference year still loses ~$56k on seed 1. |
| N1 | Medium | FIXED | Booking ids skip used ids; no collision after cancel/rebook (verified). |
| N2 | Low | PARTIAL | `get_competitors` now exposes contractor capacity, but NPC arena is empty on the plain opening. |
| N3 | Low | FIXED | `customWorkMarginCents` wired into payout math. |
| NEW-1 | High | NEW | Owner-hour conflict guard bypassed when `ownerHours`/`offFarmHours` omitted. |
| NEW-2 | Medium | NEW | `get_contractor_market` shows unadjusted quotes while booking path applies reputation/drawdown. |
| NEW-3 | Medium | NEW | Late-work reputation hit uses a different key than community standing and never reaches the contractor score that gates capacity. |
| NEW-4 | Low | NEW | Stale `@intentional-unwired` marker on `ancillary-income.ts:1`. |
| NEW-5 | Low | NEW | `record_ancillary_income` description promises `NO_OFFER` not enforced when the offer table is empty. |

## Document map

| Document | Stage / topic |
|----------|---------------|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — rates, community, reputation, machinery, profit levers, quotes/capacity visibility |
| [stage-2-capital.md](stage-2-capital.md) | Capital — buy/lease, fuel and bulk buys, maintenance, shop |
| [stage-3-booking.md](stage-3-booking.md) | Booking — quotes, capacity drawdown/reputation, cancellation, sell-side gap |
| [stage-4-delivery.md](stage-4-delivery.md) | Delivery — field effects, fuel/wear ledger, quality/timeliness, capacity |
| [stage-5-revenue.md](stage-5-revenue.md) | Revenue — offers, cumulative caps, dominance, margin, late liability, owner hours |
| [stage-6-standing.md](stage-6-standing.md) | Standing — neighbour standing and counterparty reputation, effect on future quotes |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day payback inside the ancillary caps |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, per-v1/v2 status, evidence and exact fixes |

## Severity legend

- **Critical** — revenue never settles, or the service enterprise is not modelled at all.
- **High** — core economics or agent-facing information wrong; blocks a competent operator.
- **Medium** — real but localised wiring, UX or consistency defect.
- **Low** — calibration, trap, stale metadata, or missing evidence/negative result.

## Reproduction environment

- Bun 1.4 at `/workspace/.tools/bun` (bare `bun` is not on `PATH`); workdir `/workspace/farmer-bench`.
- Public dispatcher probes: `createRun({ seed: '1' })`, `createSession(run)`, `invokeTool(session, name, args)` from `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`. All cash/mutation figures above are seed-1 dispatcher observations. `reflectionPhase` gates mutation tools; independent checks used fresh sessions.
- Full-season clock reference: `docs/reference/scripted-year-baseline.json` (365 days, three fixed seeds). `get_action_capacity` reports 1 crew / 10 machines / 1 truck on the canonical opening.
