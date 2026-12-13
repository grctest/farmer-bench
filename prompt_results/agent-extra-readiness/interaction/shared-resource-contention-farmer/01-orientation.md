# Stage 1 - Orientation: is the shared pool, booked share, weekly quote and booking tool visible before reserving?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity`: the pool, quotes and standing are published, and `bookContractor` is anti-exploit. The agent should see the market before it books.

## What the code does

- `get_contractor_market` (`src/farmbench/tools/registry/machinery.ts:1957-1980`) renders `contractorMarketView` (`:455-508`): for each service and each of eight weeks it reports `poolCrewDays`, `seededBookedCrewDays`, reputation/booking-adjusted `remainingCapacityPct`, `availableCrewDays`, quoted rate, index and `nextAvailableWeek`.
- The market view passes the live year and accumulated context: `contractorWeekQuote(seed, service, weekIndex, state.clock.yearIndex)` (`:468-473`) and `contractorAdjustedRemainingPct(quote, contractorContext(state, service, weekIndex))` (`:474-477`).
- `get_machinery_status` booking rows publish per-booking `remainingCapacityPct`, `lockedCostCents`, `cancellationPenaltyCents` (`src/farmbench/engine/observe-views.ts:4749-4821`).
- `hire_contractor` (order 72, `hire-contractor.ts:195-...`) and `cancel_contractor_booking` (`machinery.ts:1994-2055`) are advertised; `hire_contractor` is hidden when external labour is disabled (`available: externalLaborAllowed`).

## What works

The market is fully readable before booking, including the next week with room, and the booking rows disclose the penalty. The agent can see the pool and the quoted rate.

## What is broken or missing

- The booking-row readout disagrees with the market view: it derives the week from `dueDay` only (ignoring `dueYearIndex`), prices with `contractorWeekQuote(...)` without a year (defaults to year 0), and passes only that booking's `quantity` as `bookedCrewDays` (`observe-views.ts:4751-4785`, `:4815-4821`). In year 1+ or with several bookings in one week the two tools show different "remaining capacity" for the same booking (F1).
- Cancellation penalty is not part of the market tool (only of booked rows/alerts); an agent quoting before booking must infer it from the docs.

## How to fix

Reuse `contractorMarketView`'s row for a booking's week/year in the machinery status view (one authority), and add `cancellationPct`/`cancellationPenaltyCents` to `get_contractor_market` output.

## Runtime status

Not re-probed.
