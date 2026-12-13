# Stage 3 - Context feed: does `contractorContext` accumulate prior drawdown into `bookContractor`?

## Design intent

Repeated bookings in one week must see each other, or the pool is oversubscribed.

## What the code does

- `bookedCrewDaysForWeek` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:108-131`)
  filters `state.scheduled` items of kind `contractor_booking` for the service
  and **current clock year**, maps each item's start/end days to week indices,
  splits its `quantity` evenly across the weeks it spans (with a remainder
  distribution), and sums.
- `contractorContext` (`:135-146`) returns
  `{ bookedCrewDays, contractorScore: getCounterpartyReputation(state,'contractor').score }`.
- Live callers: `:157` (tiling rate), `:181` (next available week), `:510` (horizon
  hint), `:548` (future booking), `:693` (booking result readout), `:711` (immediate
  booking); and `src/farmbench/tools/registry/machinery.ts:476` (market view).
- `bookContractor` consumes it through `bookedCrewDaysForWeek`/`contractorContext`
  (`hire-contractor.ts:544-554`; `contractor-capacity.ts:370-395`).

## What works

On the live tool path the feed is real: every booking made through `hire_contractor`
is persisted as a scheduled item, so the next booking in the same year+service+week
sees the drawdown. `bookContractor` computes both the reputation-adjusted remaining
percentage and the physical free percentage and takes the minimum
(`contractor-capacity.ts:381-395`), so standing can never exceed the physical pool.

## What is broken or missing

- **The drawdown is filtered by `state.clock.yearIndex`, not by the year of the
  week being quoted or booked** (`hire-contractor.ts:114-117`). The booking path
  deliberately prices future-year windows with `bookingYearIndex`
  (`:489-493`, `:550-552`), but `bookedCrewDaysForWeek(state, service, week)`
  then drops every booking whose `dueYearIndex` is that future year. Two bookings
  for the same future week/year each see zero prior drawdown and can together
  oversubscribe the pool (F2, medium). The function's own doc comment says the
  crop year comes from `dueYearIndex` - it does for the *stored* items, but it
  compares them to the session year instead of the requested year.

## How to fix

Pass the target `yearIndex` into `bookedCrewDaysForWeek(state, service, week, yearIndex)`
and compare `item.dueYearIndex ?? yearIndex` to that, or derive the context from
the same `ContractorWeekQuote` year used to price the booking. Add a regression
test: two future-year bookings for the same week must have the second one rejected
or shrunk when the pool is small.
