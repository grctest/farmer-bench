# Stage 2 - Pool baseline: does `contractorPoolCrewDays` reflect the true available pool?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity`: the pool is a physical, seeded per-run resource that varies week to week within a narrow band; it never grows with price.

## What the code does

`contractorPoolCrewDays` (`src/farmbench/engine/contractor-capacity.ts:121-142`):

- validates `weekIndex`/`yearIndex` as non-negative safe integers,
- draws one uniform from the `contractors` RNG stream addressed by
  `yearIndex * 365 + weekIndex * 7` and a phase coordinate of
  `(yearIndex, Morning, service, weekIndex)`,
- returns `max(1, round(base * (0.85 + 0.3 * draw)))` with `BASE_POOL_CREW_DAYS`
  per service (`:89-99`).

NPC demand is a separate seeded bell curve around `PEAK_WEEK` (`:73-83`) with
`SEASON_SPREAD_WEEKS` 3 (`:86`, `:150-175`). The *available* pool is
`pool - NPC booked - agent booked`, computed through
`contractorRemainingCapacityPct` (`:178-189`) and `applyContractorBookings`
(`:479-491`).

## What works

The baseline is deterministic per seed/service/week/year, bounded in a narrow band, independent of price, and independent of the agent's cash or standing (the reputation factor is applied separately and capped by physical free crew-days in `bookContractor`, `:385-395`). Different weeks get independent draws, so the quote is knowable in advance.

## What is broken or missing

- The pool is per **service**, not one farm-wide pool (`BASE_POOL_CREW_DAYS` keyed by service). Two enterprises only contend when they book the same service in the same week - which matches the documented design (`lat.md/machinery-labor.md:83`) but narrows the prompt's "shared pool across enterprises".
- `contractorPoolCrewDays`'s `yearIndex` is honoured here, but the booking-row reader drops it (F1, stage 1).

## How to fix

No change to the baseline function. Ensure every caller passes the year (F1).

## Runtime status

Not re-probed.
