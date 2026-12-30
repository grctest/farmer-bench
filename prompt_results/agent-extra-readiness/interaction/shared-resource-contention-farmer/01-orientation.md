# 01 — Orientation

**Question.** Before the agent reserves contractor capacity, do the observation and
read-only tools surface the shared weekly crew-day pool, the per-week booked share, the
weekly quote, the 25% cancellation term, and the enabling booking tools?

## What works

- `get_contractor_market` (`src/farmbench/tools/registry/machinery.ts:2081` →
  `contractorMarketView`, `machinery.ts:446`) publishes, per service and for eight weeks:
  `poolCrewDays`, `seededBookedCrewDays`, `bookedCrewDays` (seeded + this farm's
  bookings/markers), `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`,
  `quotedRateCentsPerAcre`, `index`, and `nextWeekWithCapacity`. It also publishes
  `cancellationPct: 0.25` at the response root.
- `get_machinery_status` reuses the same `contractorMarketView`, so its contractor block
  agrees exactly with `get_contractor_market` (`probe-01`: both 38.46% / 9 crew-days / 3930c
  for seed 1, `till`, week 0).
- `get_shared_market` (`src/farmbench/tools/registry/foundation.ts:970`, `sharedMarketReport`)
  publishes the same adjusted quote (`contractorContext` with the NPC share) for the
  requested service.
- Observation does name the next enabling tool: `hire_contractor` for combine harvest /
  till / hauling / tiling / baling / trucking (`src/farmbench/engine/observe-views.ts:8440`),
  `spray_field` for spraying, `plant_field` for plant/drill.
- The cancellation term is discoverable before a booking via `get_contractor_market`
  (`cancellationPct`), the booking tool description, and each booked item's
  `cancellationPenaltyCents` (`observe-views.ts:8187`).

## What is broken or missing for an AI agent

1. **The Morning briefing overstates the shared pool.** `buildObservation`'s contractor
   quote strips (`observe-views.ts:8201` `quoteWeeksFor`, plus the per-service copies at
   `8241`, `8269`, `8307`, `8343`, `8379`) build `contractorAdjustedRemainingPct` from
   `bookedCrewDays` (scheduled items only) and omit the opponent-arena `npcBookedSharePct`
   that `contractorContext` supplies to the gate. For seed 1, `till`, week 0 they report
   `remainingCapacityPct: 84.62`, `availableCrewDays: 22`, `quotedRateCents: 2590`, while
   `get_contractor_market` reports `38.46`, `9`, `3930`.
   Evidence: `probes/probe-01-orientation-surfaces.seed1.out` → `baseline.observation` vs
   `baseline.market`.
2. **Observation ignores immediate-hire crew-day markers.** After an immediate
   `hire_contractor` (4 crew-days on F-001), `get_contractor_market` moves to
   `bookedCrewDays: 8`, `availableCrewDays: 8`, while `get_observation` remains at
   `bookedCrewDays: 4`, `availableCrewDays: 22`. The briefing therefore shows a pool that
   looks untouched after the agent has spent it.
   Evidence: `probe-01` → `afterImmediateHire.market` vs `afterImmediateHire.observation`;
   root cause: `bookedCrewDaysForWeek` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:119`)
   knows about `hire_contractor_crew:` / `custom_job_crew:` markers, while the observation
   quote strips filter only `contractorBookings` (`observe-views.ts:8089`).
3. **Three quote surfaces disagree.** `get_contractor_market` / `get_machinery_status` /
   `get_shared_market` use the arena-adjusted quote; `get_observation` uses seeded-only
   remaining capacity; `get_worker_exposure.capacity.crewPool`
   (`crewPoolStatus`, `src/farmbench/engine/workforce.ts:1391`, exposed only at
   `src/farmbench/tools/registry/labor.ts:2195`) uses only `contractorWeekQuote`, so it
   reports `84.615%` remaining even after the gate says `38.46%`.
   Evidence: `probe-01` → `baseline.workerExposureCrewPool`.
4. **The briefing omits the cancellation term until a booking exists.** The contractor block
   in `get_observation` has no `cancellationPct` field; only `get_contractor_market` and the
   booking response publish it. An agent using only the briefing must learn the 25% term by
   reading the booking tool description or after booking.
5. **`get_action_capacity` does not mention contractor capacity.** The primary capacity
   readout reports crew/machine hours only; the shared contractor pool is reachable only via
   the dedicated market tool or a worker-specific exposure call.

## How to fix

- Route every contractor quote surface through one shared view helper built on
  `contractorContext(state, service, weekIndex, yearIndex)` (pool, seeded demand, own
  `bookedCrewDaysForWeek`, reputation, `npcContractorSharePct`) and
  `contractorAvailableCrewDays`. Replace the hand-rolled `quoteWeeksFor` filters in
  `observe-views.ts:8201-8430` and the per-service copies; stop reading only
  `contractorBookings` for drawdown.
- Add `cancellationPct: CONTRACTOR_CANCELLATION_PCT` and `nextAction: 'hire_contractor'`
  (or the service-specific enabling tool) to the observation contractor block.
- Make `crewPoolStatus` consume `contractorContext` (or delete it in favour of the market
  view) and surface the pool in `get_action_capacity` or the Morning briefing so an agent
  does not have to discover `get_worker_exposure` first.
- Add a regression test asserting `observation.contractor.quotes[s].weeks[w]` equals
  `get_contractor_market.quotes[s].weeks[w]` on `remainingCapacityPct`, `availableCrewDays`
  and `quotedRateCents` after an immediate hire and after scheduled bookings.
