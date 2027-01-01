# Shared-resource contention farmer

Audit of the shared weekly contractor crew-day pool and cross-enterprise cancellation terms,
for `prompts/extra-prompts/interaction/06-shared-resource-contention-farmer.md`.
Re-derived from current source and fixed-seed (`--seed 1`) dispatcher probes on 2026-12-29.

## Verdict (post-implementation, 2026-12-31)

**Enforced.** Every finding F1–F10 is implemented and verified in the current tree; F11
(adding contractor metrics to the committed 365-day reference artifact) remains the sole
Blocked item because regenerating that artifact is prohibited in this environment. The
weekly crew-day cap now survives Night settlement (worked crew-days stay drawn through a
durable marker), the observation, market, machinery-status, shared-market and worker-exposure
surfaces all publish the same NPC- and booking-adjusted availability and rate, the
cancellation term and its helper sit on the single live forfeiture path, and single-week
refusals name the week. See "Implementation status" in
[findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md).

## Verdict (2026-12-29 audit, kept as historical evidence)

**Partial — the shared weekly crew-day pool is enforced within an open week and the 25%
cancellation penalty is uniform across enterprises, but weekly exclusivity leaks once a
booking settles (same-week capacity is freed mid-week) and the observation surfaces
misreport the availability that the booking gate enforces.**

- What works end-to-end: seeded per-service weekly pool (`contractorPoolCrewDays`), the
  `hire_contractor` capacity gate for open bookings, cross-week independence, multi-week
  crew-day splitting, the single 25% forfeiture authority across enterprises, and Night
  settlement (cost debit, standing delta, forfeiture notice).
- What fails the lens: a settled booking is removed from `state.scheduled`, so
  `bookedCrewDaysForWeek` stops counting the crew-days it consumed and the same week's pool
  is re-opened (`probe-03`). The pure booking authority `bookContractor` also ignores the
  `npcBookedSharePct` passed by `contractorContext`, and the main Morning briefing omits the
  NPC arena share and immediate-hire drawdown entirely (`probe-01`).

## Stage matrix

| # | Stage | Status | Key evidence |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Partial | `probe-01` (market 9 crew-days vs observation 22) |
| 2 | [Pool baseline](02-pool-baseline.md) | Pass | `contractorPoolCrewDays('1','till',0,0) = 26`; `probe-01` |
| 3 | [Context feed](03-context-feed.md) | Partial | `probe-01`, `probe-02`; `contractorContext`/`bookedCrewDaysForWeek` |
| 4 | [First booking](04-first-booking.md) | Pass | `probe-01`, `probe-02` |
| 5 | [Repeated bookings](05-repeated-bookings.md) | Partial | `probe-02` bounded; `probe-03` mid-week release |
| 6 | [Cross-week booking](06-cross-week-booking.md) | Pass | `probe-02` weeks 0/1/2/3 independent; multi-week split |
| 7 | [Cancellation consistency](07-cancellation-consistency.md) | Pass | `probe-03` 25,900c / 22,663c at 25% for both enterprises |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) | Partial | `probe-03` settlement + same-week rebook; no contractor metrics in reference artifact |

## Findings at a glance

1. **High** — Settled bookings release their crew-days from the same week's pool; sequential
   same-week bookings can exceed the weekly cap (`probe-03`; `bookedCrewDaysForWeek`,
   `settleDueContractorBookings`).
2. **High** — `bookContractor` accepts `contractorContext`'s `npcBookedSharePct` by object
   spread but never reads it, so direct callers (e.g. `custom-job-market`) bypass the
   published arena share (`probe-01`; `bookContractor` options/`contextForWeek`).
3. **Medium-High** — `get_observation` contractor quote strips ignore the NPC arena share and
   immediate-hire markers and misattribute multi-week windows, reporting 22 crew-days
   available where the gate enforces 9 (`probe-01`; `observe-views.ts`).
4. **Medium** — Market `quotedRateCents` is not the rate `hire_contractor` charges (adjusted
   vs seeded quote); `tiling` is the exception (`probe-01`, `probe-02`).
5. **Medium** — `cancellationPenaltyCents` is a published helper with no live caller; live
   paths use `cancellationPenaltyFromCostCents` / `contractorBookingCancellationCents`.
6. **Low** — Single-week refusals report the multi-week reason string (`probe-01`, `probe-02`).
7. **Low** — `crewPoolStatus` (only surfaced by `get_worker_exposure`) reports seeded-only
   remaining capacity and no cancellation term (`probe-01`).
8. **Low** — `get_shared_market` ignores immediate-hire markers; booking rows quote year 0
   and only their own crew-days.

Full severity-ranked detail and file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).

**Post-implementation status (2026-12-31):** F1–F10 are Implemented and verified; F11 is
Blocked (reference-artifact regeneration is prohibited and would require a year-long run).
The original findings above remain as the audit record; see the "Implementation status"
section of [findings-and-fixes.md](findings-and-fixes.md) for per-finding evidence.
Method, evidence classes and the 365-day limitation: [verification.md](verification.md).

## Report contents

- [verification.md](verification.md)
- [01-orientation.md](01-orientation.md)
- [02-pool-baseline.md](02-pool-baseline.md)
- [03-context-feed.md](03-context-feed.md)
- [04-first-booking.md](04-first-booking.md)
- [05-repeated-bookings.md](05-repeated-bookings.md)
- [06-cross-week-booking.md](06-cross-week-booking.md)
- [07-cancellation-consistency.md](07-cancellation-consistency.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- Probes:
  - [probe-01-orientation-surfaces.seed1.ts](probes/probe-01-orientation-surfaces.seed1.ts)
  - [probe-02-shared-pool-contention.seed1.ts](probes/probe-02-shared-pool-contention.seed1.ts)
  - [probe-03-cancellation-and-settlement.seed1.ts](probes/probe-03-cancellation-and-settlement.seed1.ts)

## Documentation anchors

- `lat.md/machinery-labor.md#Contractor capacity` — per-service weekly pools, seeded variation,
  25% cancellation term, anti-exploit rule in `bookContractor`.
- `lat.md/scheduler.md#Capacity` — capacity resource derivation and the scheduler contract.
- `lat.md/scheduler.md#Contractor service contracts` — booking tool and quote context.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` — background only;
  no contractor crew-day authority lives here (scope guard).
