# Stage 4 — Competitor occupancy

Question: does `createCompetitorSystem` change the queue or price when a rival fills capacity?

## What works

- **source-verified** `createCompetitorSystem` advances the arena on the tick
  (`src/farmbench/engine/competitor-arena.ts:175-185`), and `advanceCompetitorArenaState` refreshes the rolling seven-day elevator slots from the competitor catalog (`:300-335`).
- **source-verified** Slots carry `capacityUnits`, `bookedUnits` and per-owner shares
  (`elevatorSlots`, `:110-160`; report `:210-240`).
- **source-verified** The ranking reads them: `competitorQueueBuForDay` sums booked units and
  `occupancyShare = competitorBu / (1 + distanceKm/PROVISIONAL_ELEVATOR_DISTANCE_KM)` is added to each
  buyer's `queuedBu` (`logistics.ts:289-295`, `:490-505`), which raises `queueWaitHours` and
  `queueIdleCostCents` and lowers `netRevenueCents` (`elevator.ts:650-700`).

## What is broken

- **source-verified** Occupancy affects only the queue/cost term. The quoted `priceCentsPerBu`, basis
  and premium are independent of rival capacity, so a crowded market does not move the quoted basis
  or the headline price at all.
- **source-verified** `advanceCompetitorArenaState` is a no-op when re-run on the same clock
  (documented in `lat.md/events-markets.md:45`), so occupancy only changes on a new day.

Fix: let occupancy pressure reduce the quoted basis (a scarcity term), or document that competition is queue-only.
