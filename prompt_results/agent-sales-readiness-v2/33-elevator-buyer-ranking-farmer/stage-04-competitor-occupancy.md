# Stage 4 - Competitor occupancy

**Question:** does `createCompetitorSystem` change the queue or price when a rival fills capacity?

**Answer:** not dynamically. Rival elevator occupancy is a fixed catalog share stamped into the arena slots; the daily competitor system updates rivals' NAV/cash and re-stamps the same occupancy. It changes the queue only because that static share enters the queue arithmetic.

## What works (source-verified)

- `createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:171-178`) is registered by `createRun` when the catalog has competitors (`src/farmbench/engine/facade.ts:315-317`) and runs `advanceCompetitorArenaState` each completed day (`competitor-arena.ts:265-334`).
- `advanceCompetitorArenaState` updates each competitor's NAV and cash from behaviour, crew, machines, crops and a seeded jitter (`:282-318`), then refreshes `elevatorSlots` (`:319-333`).
- `elevatorSlots` sets `bookedUnits` from `competitorBookedUnits(definition)` - the catalog `contractor_capacity_pct` - capped at 5,000, for every one of the seven days (`:103-150`, `:23-31`). The only per-day variation is which owner id is attached (`ownerBookedUnits[index % owners.length]`, `:135-147`).
- That `bookedUnits` is read by the booking gate (`logistics.ts:1355`) and by the ranking's `occupancyShare` (`:480`, `:495-528`), so it does affect queue estimates and capacity.

## What is broken or missing for an agent

### N33-02 - A rival "filling capacity" is not an event

Competitor occupancy never changes in response to a rival's activity: the daily system recomputes the same `bookedUnits` from the static catalog percentages, and nothing consumes or releases it as the season runs. The `ownerId` rotation makes `get_elevator_slots` look like different owners hold different shares, but every slot has the same booked total. An agent that reads "competitor occupancy" gets a constant, not a live crowding signal.

**Fix:** model competitor bookings as state that changes with their activity (or at least document that occupancy is a fixed provisional share); make the per-owner rows reflect per-owner booked units instead of rotating one total.

## Evidence

- Source symbols: `createCompetitorSystem`, `advanceCompetitorArenaState`, `elevatorSlots`, `competitorBookedUnits`, `competitorQueueBuForDay`.
- Live-caller chain: Night/day tick -> `createCompetitorSystem.run` (`competitor-arena.ts:172-177`) -> `advanceCompetitorArenaState` -> `elevatorSlots`; read by `schedule_delivery` (`logistics.ts:1355`) and `rankHaulDestinations` (`:480`).
- No dispatcher probe was run.
