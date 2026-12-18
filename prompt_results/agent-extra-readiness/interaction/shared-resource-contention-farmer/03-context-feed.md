# Stage 3 — Context feed

**Question:** Does `contractorContext` accumulate prior bookings' drawdown and hand it to `bookContractor` on the live tool path?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` (87): bookings are bounded by remaining physical crew days; standing is only a priority signal. `lat.md/scheduler.md#Contractor service contracts` (180): `contractorContext` "resolves its per-week quote context". The suspected seam in the prompt is that `bookContractor` is a pure function fed accumulated drawdown by `contractorContext`.

## What works

- **`contractorContext` is live and state-derived.** `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` (144–153) returns `{ bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex), contractorScore: getCounterpartyReputation(state, 'contractor').score }`.
- **`bookedCrewDaysForWeek` accumulates real prior bookings.** `hire-contractor.ts:113–140` filters `state.scheduled` for `kind === 'contractor_booking'` with the matching `productId` and year, maps each item's `startDay`/`endDay` to weeks, and splits its `quantity` evenly across the weeks it spans (including a remainder). So a multi-week booking cannot be counted wholly in every week.
- **Both `bookContractor` call sites feed the drawdown.** Future path: `hire-contractor.ts:546–557` passes `bookedCrewDaysForWeek: (week) => bookedCrewDaysForWeek(state, service, week)` and spreads `...contractorContext(state, service, startWeek)`. Immediate path: `hire-contractor.ts:716–725` does the same for the current week.
- **The gate consumes it correctly.** `bookContractor` (`contractor-capacity.ts:363–436`) builds `contextForWeek` (383–388) from the supplied callback, computes remaining/available via `contractorAdjustedRemainingPct` (390) and `contractorAvailableCrewDays` (397), admits only `crewDays <= availableCrewDays` (401), and checks candidate future weeks with per-week contexts (423–429).
- **The quote helpers use the same context.** `contractorMarketView` (`machinery.ts:463–466`), `observe-views.ts:5518–5539`, `foundation.ts#sharedMarketReport` (940–961), and `tilingRatePerAcre` / `nextAvailableWeekForService` (`hire-contractor.ts:155–197`) all call `contractorContext`.

**Live caller chain (feed):**
`hire_contractor` handler (`hire-contractor.ts:209`) → `bookContractor` call (`hire-contractor.ts:546` future, `716` immediate) → `contractorContext` (`hire-contractor.ts:144`) → `bookedCrewDaysForWeek` (`hire-contractor.ts:113`) → `state.scheduled` `contractor_booking` rows (written at `hire-contractor.ts:641–673`).

## What is broken or missing for the agent

- **F1 — the feed is incomplete: immediate bookings write no `contractor_booking` row.** The only writer of `kind: 'contractor_booking'` in the whole `src/` tree is the future/`bookOnly` branch (`hire-contractor.ts:641–673`, `kind` at 645). The immediate branch (`hire-contractor.ts:714–1316`) calls `bookContractor` for a capacity check (716) but on success only posts a ledger entry (1211–1223) and appends a `contractorOrder` to `state.workOrders` (1227–1272). Its `crewDays` therefore never enter `bookedCrewDaysForWeek`, and the feed is stale for every subsequent immediate booking in that week. This is the central defect; see `findings-and-fixes.md#F1`.
- **F2 — the feed is year-blind for next-year bookings.** `bookedCrewDaysForWeek` filters `(item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex` (hire-contractor.ts:123), and `contractorContext` takes no year argument (144–153). A `bookOnly` booking whose `startDay < clock.day` is assigned `bookingYearIndex = clock.yearIndex + 1` (hire-contractor.ts:497–500), but its drawdown is never fed back when the agent is still in the current year. See `findings-and-fixes.md#F2`.
- **F6 — the drawdown quantity is derived from acres only.** `crewDays = max(1, ceil(acres / 10))` in both branches (`hire-contractor.ts:501`, `:715`); service intensity and the recorded-only nature of baling/hauling/trucking (`hire-contractor.ts:68–72`) do not change the drawdown. See `findings-and-fixes.md#F6`.

## How to fix

- F1: add a persisted per-`(yearIndex, weekIndex, service)` crew-day drawdown seam written by **both** booking branches and read by `bookedCrewDaysForWeek`; keep Night settlement scoped to future `contractor_booking` rows so the immediate marker cannot be charged twice.
- F2: add a `yearIndex` parameter to `contractorContext` and `bookedCrewDaysForWeek` and pass `bookingYearIndex` at every call site, including the response `remainingCapacityPct` (`hire-contractor.ts:704–707`) and `nextAvailableWeekForService` (172–197).
- F6: publish a per-service crew-days-per-acre table and use it in both branches instead of `ceil(acres/10)`.
