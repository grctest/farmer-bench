# Stage 6 — Cross-week booking

**Question:** Book a later week — is each week's pool tracked independently, with no stale availability freeing committed days?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` (85–86): each service has its own seeded weekly draw; demand peaks near `PEAK_WEEK`; NPC booked share follows a bell curve; the pool is knowable in advance. `lat.md/scheduler.md#Capacity` (43–55): capacity is derived once per tick so snapshot, reserve, and dispatch agree.

## What works

- **Weeks are independently keyed.** `contractorPoolCrewDays(seed, service, weekIndex, yearIndex)` (`contractor-capacity.ts:142–163`) draws on `yearIndex*365 + weekIndex*7` and a week-salted coordinate; `contractorBookedShare` (171–196) uses the same week key plus a `+1` stream. Two different weeks cannot share a draw.
- **Multi-week bookings are apportioned, not duplicated.** `bookedCrewDaysForWeek` (`hire-contractor.ts:133–139`) computes `firstWeek`/`lastWeek` from `contractorSpec.startDay`/`endDay`, divides `quantity` by `weekCount`, and assigns the remainder to the earliest weeks — so a booking spanning weeks W and W+1 draws from both, not twice from one.
- **Future-week search checks each week's own availability.** `bookContractor`'s `nextWeekWithCapacityFor` (`contractor-capacity.ts:254–280`, called at 423–429) re-quotes each candidate week and applies `contextForWeek(week)`; the tool's `nextAvailableWeekForService` (`hire-contractor.ts:172–197`) does the same. The 8-week market horizon is published consistently (`hire-contractor.ts:503–538`; `contractor market` publishes 8 weeks at `machinery.ts:1958`), so a committed week beyond the horizon cannot be silently offered.
- **Observation shows a week-by-week strip** with per-week `bookedCrewDays`, `availableCrewDays`, `nextAvailableWeek` (`observe-views.ts:5509–5541`, `5736–5808`), so the agent can compare weeks before committing.

**Live caller chain (cross-week):**
`hire_contractor(bookOnly, startDay in week W+2)` → `bookContractor` (`hire-contractor.ts:546`, `yearIndex: bookingYearIndex` at :553) → `contractorWeekQuote(seed, service, W+2, yearIndex)` (`contractor-capacity.ts:389`) → `contractorPoolCrewDays(..., W+2, yearIndex)` (`contractor-capacity.ts:142`) → per-week `contextForWeek` (`contractor-capacity.ts:383–388`) → `bookedCrewDaysForWeek(state, service, W+2)` (`hire-contractor.ts:113`).

## What is broken or missing for the agent

- **F2 (HIGH) — next-year bookings mix two years' contexts.** `bookOnly` with `startDay < state.clock.day` is treated as next year: `bookingYearIndex = state.clock.yearIndex + 1` (`hire-contractor.ts:497–500`). `bookContractor` receives `yearIndex: bookingYearIndex` (553), so the **pool quote** is next year's — but the **drawdown and remaining readout** come from `contractorContext(state, service, startWeek)` (556) and `bookedCrewDaysForWeek` (554–555), both of which filter to `state.clock.yearIndex` (`hire-contractor.ts:123`, 144–153). The response's `remainingCapacityPct` (704–707) likewise uses the current-year context. Consequences:
  - An agent booking next-year work late in the season is told a remaining capacity computed against this year's pool/drawdown, not the pool the booking will consume.
  - Repeated next-year bookings do not accumulate against each other (`bookedCrewDaysForWeek` excludes rows whose `dueYearIndex !== clock.yearIndex`), so next year's pool can be oversubscribed.
  - `nextAvailableWeekForService` (172–197) is passed `bookingYearIndex` for the quote but still uses `contractorContext` (current year) for drawdown.
  - Fix: add a `yearIndex` parameter to `contractorContext` and `bookedCrewDaysForWeek` and thread `bookingYearIndex` through every call in this branch and the response. See `findings-and-fixes.md#F2`.
- **F1 (cross-reference):** immediate bookings in a later week (current immediate path) have the same missing-drawdown problem as stage 5.
- **Design note (not a defect):** the 8-week horizon means an agent cannot reserve a week further out even if the published pool is free; `hire_contractor` returns `CONTRACTOR_UNAVAILABLE` with a next-week hint (`hire-contractor.ts:521–537`). This is a published constraint, not stale availability.

## How to fix

- F2 as above; additionally stamp the next-year `contractor_booking` row's `weekIndex` and `dueYearIndex` consistently with the year used for the quote (`hire-contractor.ts:641–673`) so observation (`observe-views.ts:5435`, which derives `weekIndex` from `dueDay` only) does not fold a next-year booking into the current-year strip.
