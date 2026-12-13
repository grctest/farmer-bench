# Stage 6 - Cross-week booking: is each week's pool independent with no stale availability?

## Design intent

Book a later week; committed days must not reappear and each week must track its own pool.

## What the code does

- `contractorPoolCrewDays` and `contractorBookedShare` are seeded per `(service, weekIndex, yearIndex)` (`src/farmbench/engine/contractor-capacity.ts:121-175`), so weeks are independent draws.
- `bookedCrewDaysForWeek` maps each booking's `startDay..endDay` to week indices and splits `quantity` across them (`hire-contractor.ts:118-130`), so a multi-week booking is counted in each week it spans.
- The horizon is bounded: `hire_contractor` refuses windows beyond the current week + 7 with `CONTRACTOR_UNAVAILABLE` and an eight-week market hint (`hire-contractor.ts:494-530`); `get_contractor_market` publishes eight weeks (`machinery.ts:1966-1974`).

## What works

Weeks are independent and a later-week booking does not free or consume an earlier week. The eight-week horizon keeps the quoted pool close to the booked pool.

## What is broken or missing

- The same year-scoping bug (F2): a booking made for a later *year* is not counted against that year's weeks.
- A multi-week booking's `quantity` is split evenly with integer remainder (`hire-contractor.ts:128-130`); `crewDays = ceil(acres/10)` is a single number, so a booking spanning two weeks is half-counted in each. That matches "crew days" as a total, but a booking that needs all its crew days inside one week could be admitted against a week it only half-occupies. Low severity, documented only in code.

## How to fix

Year-scope the drawdown (F2) and, if crew days are not fungible across the booking window, count the full quantity in each week it spans (or require the window to be one week).

## Runtime status

Not re-probed.
