# 06 — Cross-week booking

**Question.** When a later week is booked, is each week's pool tracked independently, with no
stale availability freeing committed days?

## What works

- Week scoping is real and evaluated independently. `bookedCrewDaysForWeek`
  (`hire-contractor.ts:119`) splits a scheduled window across `startDay..endDay` weeks via
  `firstWeek`/`lastWeek`, and `contractorPoolCrewDays` / `contractorBookedShare` key on
  `weekIndex` and `yearIndex`.
- Seed-1 evidence (`probe-02`):
  - Baseline: week 0 available 9, week 1 available 7, week 2 available 5, week 3 available 4.
  - Saturating week 0 (booked 16 / available 4) did **not** change weeks 1–3: week 1 stayed
    `bookedCrewDays: 9`, `availableCrewDays: 7`, and a 4-crew-day F-003 booking into week 1
    succeeded (`lockedCostCents: 103250`), moving week 1 to `bookedCrewDays: 13`,
    `availableCrewDays: 5` while week 0 remained `bookedCrewDays: 16`, `availableCrewDays: 4`.
  - A larger week-1 request (F-002, 8 crew-days) was refused against week 1's own remaining
    7 crew-days, not because of week-0 saturation.
  - Multi-week window: F-001 days 15..26 (weeks 2 and 3, 4 crew-days total) split evenly —
    week 2 booked `20 → 22`, week 3 booked `15 → 17`, each consuming 2 crew-days.
- The eight-week booking horizon (`hire-contractor.ts:540-575`) prevents writing far-future
  rows that the quote surface cannot show; the quoted surface and the booking horizon agree.

## What is broken or missing for an AI agent

1. **Observation still leaks the year across weeks.** `quoteWeeksFor` in `observe-views.ts`
   (`:8201-8235`) filters bookings by `booking.weekIndex === weekIndex` without checking
   `booking.dueYearIndex`. A booking made late in the season for next year (allowed via
   `bookingYearIndex` at `hire-contractor.ts:462-465`) will show up as consuming the current
   year's same week in the observation strip (and is dropped from the next year's strip).
   The gate and `get_contractor_market` are year-aware and correct.
2. **Year-0 quote on the observation booking rows.** `observe-views.ts:8124` calls
   `contractorWeekQuote(seed, service, weekIndex)` with no year argument, so next-year
   booking rows are priced against year 0.
3. **Week release after settlement (cross-week variant).** The same weekly-pool release in
   stage 5 also applies to a booking that settles inside a multi-week window: the unsplit
   remainder is dropped from `scheduled` at settlement and re-opens the current week's pool
   while the window's later weeks are no longer counted either.

## How to fix

- Make observation and `get_shared_market` call `bookedCrewDaysForWeek(state, service, week,
  state.clock.yearIndex)` rather than re-filtering `contractorBookings` locally, and pass
  `state.clock.yearIndex` into every `contractorWeekQuote` call in `observe-views.ts`.
- Preserve the per-week consumption of settled bookings as in stage 5 (especially for
  multi-week windows, write the per-week share into the durable weekly marker when the
  window settles).
- No change is needed to `contractorPoolCrewDays` / `contractorBookedShare` week-keying.
