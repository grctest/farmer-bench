# Agent readiness audit v2 — custom-hire operator (selling field services)

Re-analysis of FarmBench for **agentic readiness under one narrow enterprise**: an AI agent running a custom-hire / field-services business (selling tillage, planting, spraying, harvest and hauling capacity to neighbours, with a small owned base) over a full 365-day, four-phase season. This folder is deliberately separate from `agent-readiness/` (the stale v1 audit) so runs do not clobber each other.

## Scope

Audit whether this service enterprise works *end-to-end through the public tool surface*: are actions **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result)? Crop/livestock depth is out of scope except where a custom job needs a field or a machine. The farmer's home life and post-death succession are excluded.

## Method

1. Read design intent first from all non-test `lat.md/*.md` docs plus root `README.md`, concentrating on `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/community-welfare.md#Community standing`, `lat.md/scheduler.md`, `lat.md/finance.md`, and `lat.md/tool-catalog.md`. Also read `agent-readiness/implementation-status.md` (7 fix passes) and `CHANGELOG.md` for current state.
2. Read the v1 audit (`agent-readiness/custom-hire-operator-farmer/`) for reference only; re-derived every finding from current source.
3. Verified each v1 finding against current `src/...` symbols and line numbers, and ran fixed-seed (`1`) dispatcher probes via `createRun`/`createSession`/`invokeTool` (no live model provider).
4. Traced all seven stages of the prompt's section 3: orientation, capital, booking, delivery, revenue, standing, profit.

## Bottom line (fresh — v1 has been largely superseded)

**Partially agent-ready; the money-settlement core is now honest but the service business itself is still not modelled.**

What now works (verified with seed 1):
- `record_ancillary_income` posts real cash and a balanced ledger even when a job is capped or loss-making, and always returns `OK` — the v1 batch-rollback trap is gone (`src/farmbench/tools/registry/finance.ts#record_ancillary_income`:1645-1782; probe: capped job posted +600c, loss job posted −3,000c).
- The per-phase ancillary cap is now **cumulative**: a second job in the same morning only received the remaining 1,000c of the 6,000c cap after a 5,000c job (`finance.ts`:1615-1626).
- Capital is real: `buy_machine`/`lease_machine`/`sell_machine`/`refuel`/`schedule_maintenance`/`manage_shop` settle and mutate state; `get_action_capacity` now reports state-derived crew/machines (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`).
- Booking, the 25% cancellation penalty, standing/reputation mutations and read-only views are reachable and functional.

What is still broken or missing for this persona:
- **No sell-side demand/offer seam.** `custom_offer:` entries are read but never written, so `record_ancillary_income` self-reports rate/units from caller arguments; no `quote_custom_job` / `post_custom_offer` / `accept_custom_job` tool exists (F2/F9).
- **Contractor quotes/capacity are invisible.** `get_contractor_rate` is a caller-fed calculator; `contractorWeekQuote` is only used inside `hire_contractor` after a booking decision; observation has no contractor view and `get_competitors` is inert on the seed-1 opening (F5 + N2).
- **Bookings are stateless and standing-blind.** `applyContractorBookings` and `reputationAdjustedContractorCapacityPct` have no callers; `bookContractor` recomputes capacity from `(seed, service, week)` every call (F6).
- **Cost/quality attribution is wrong.** Contractor jobs post no fuel/wear and consume no machine hours; plant/drill/spray are notice-only but charged in full (F8/F11).
- **Late liability is uncharged**, `clientId` is unvalidated, and two competing cancellation constants (25% vs documented 15%) coexist (F4/F14/F17).
- **No fixed-seed custom-hire season evidence**; the only 365-day reference loses ~$55k on seed 1 (F18). Dominance guard is advisory, owner-hour conflict and the documented margin helper remain unwired (F3b/F12/N3).

"Pay back machinery, fuel and upkeep within the ancillary caps" still cannot be demonstrated from the shipped surface.

## Findings at a glance

Status legend: **FIXED** = re-derived from current code/tests and verified; **still-open** = defect present in current code (probe where noted); **PARTIAL** = one half fixed, the other half still open. Severity: **Critical** = revenue never settles or enterprise not modelled; **High** = core economics or agent-facing information wrong; **Medium** = localised wiring/UX defect; **Low** = calibration, trap, or missing evidence.

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| F1 | Critical | FIXED | Capped ancillary jobs post real cash and return OK (no batch rollback). |
| F2 | Critical | still-open | No sell-side offer pipeline; offers are dead code, revenue is caller self-reported. |
| F3 | High | PARTIAL | Cumulative per-phase cap FIXED; dominance guard still advisory only. |
| F4 | High | still-open | `customWorkLateLiabilityCents` has no callers; late jobs cost no money. |
| F5 | High | still-open | Real contractor quotes/capacity not exposed by any read path. |
| F6 | High | still-open | `applyContractorBookings` / `reputationAdjustedContractorCapacityPct` dead; pool stateless. |
| F7 | Medium | still-open | `share_equipment` debits `custom_work`, producing negative fee revenue. |
| F8 | Medium | still-open | Contractor work posts no fuel/wear and consumes no machine hours. |
| F9 | Medium | still-open | `hire_contractor` is buyer-side only; no sell-side counterparty. |
| F10 | Medium | still-open | `get_profit_levers` still has no custom-hire lever (`focus` fallback now present). |
| F11 | Medium | still-open | `plant`/`drill`/`spray` immediate hires are notice-only but charged in full. |
| F12 | Low | still-open | `ownerHourConflict` / `offFarmWageCents` (and margin helper) unwired. |
| F13 | Low | still-open | Canonical opening gifts the full ten-machine fleet; no service-operator opening. |
| F14 | Medium | still-open | `clientId` unvalidated; late hits can land on a phantom counterparty. |
| F15 | Medium | FIXED | Loss-making job now posts the real loss and returns OK. |
| F16 | Low | FIXED | Cap truncation is OK, so it no longer trips the 3-strike tool lockout. |
| F17 | Medium | still-open | Two cancellation constants: tool uses 25%, engine/doc uses 15%. |
| F18 | Medium | still-open | No custom-hire driver or profitable fixed-seed reference. |
| N1 | Medium | NEW / still-open | Positional `bookingId` can collide after a cancellation. |
| N2 | Low | NEW / still-open | `get_competitors` "shared contractor capacity" is inert (empty arena on seed 1). |
| N3 | Low | NEW / still-open | `customWorkMarginCents` dead; payout margin duplicated inline. |

## Document map

| Document | Stage / topic |
|----------|---------------|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: rate, community, reputation, machinery, profit levers, capacity |
| [stage-2-capital.md](stage-2-capital.md) | Capital: buy/lease, fuel and bulk buys, maintenance, shop |
| [stage-3-booking.md](stage-3-booking.md) | Booking: quotes, capacity, cancellation, sell-side gap |
| [stage-4-delivery.md](stage-4-delivery.md) | Delivery: field work, fuel/wear, quality/timeliness, capacity |
| [stage-5-revenue.md](stage-5-revenue.md) | Revenue: ancillary recording, cumulative caps, margin, liability |
| [stage-6-standing.md](stage-6-standing.md) | Standing: neighbour standing and counterparty reputation |
| [stage-7-profit.md](stage-7-profit.md) | Profit: fixed-seed 365-day payback inside caps |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with per-v1 status, evidence and exact fixes |

## Reproduction environment

- Bun 1.4 at `/workspace/.tools/bun` (bare `bun` is not on `PATH`).
- Public dispatcher probes: `createRun({ seed: '1' })`, `createSession(run)`, `invokeTool(session, name, args)` from `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`. All cash/mutation figures above are seed-1 dispatcher observations.
- Full-season clock: `farmbench run --driver scripted_farm_year --seed 1` (1,460 ticks / 365 days).
