# Quote and book

Contractor booking is the sole field-work path for a zero-machine farm. This area checks quoting, window reservation and the payable-posting seam.

## Documented intent
- `lat.md/machinery-labor.md#Contractor capacity`: `[[src/farmbench/engine/contractor-capacity.ts#bookContractor]]` reserves crew days against `[[src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays]]`, quoted by `[[src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents]]` and posted by `[[src/farmbench/engine/contractor-capacity.ts#applyContractorBookings]]`.
- `lat.md/events-markets.md` (market rhythm/service prices) and `lat.md/finance.md` (payables).

## Current source
- `bookContractor` validates pool capacity, a 9-week horizon and `nextWeekWithCapacityFor`; it stamps `contractorSpec` with `startDay`/`endDay` and the 25% cancellation term. `[source-verified]` (`contractor-capacity.ts:238,352–433`).
- `hire_contractor` now rejects overlapping `[startDay,endDay]` windows for the same field/service with code `WINDOW_OVERLAP` and reports `conflictingBookingId`. `[source-verified]` (`tools/registry/machinery.ts:2255–2285`).
- `bookedCrewDaysForWeek` now spreads a booking's crew-days across every covered week (integer division + remainder) instead of charging only the start week. `[source-verified]` (`machinery.ts:495–525`, commit `d65e9624`).
- `get_contractor_market` exposes 9 weeks of state-derived quotes; `contractorMarketView` applies `contractorAdjustedRemainingPct` with the caller's booking context. `[source-verified]` (`machinery.ts:543–575,1982`).

## Gaps
- **CG-3′ (new):** `WINDOW_OVERLAP` is returned by a tool but is **not** in any registered result-code set. `[runtime-probed]` `isKnownToolCode('WINDOW_OVERLAP') === false`; dispatcher converts unknown handler codes to `HARNESS_ERROR` (`dispatcher.ts:1460–1467`). The overlap is now blocked, but the agent sees a harness fault instead of a domain rejection.
- **CG-4:** `get_contractor_rate` returns the raw seeded `contractorWeekQuote` and ignores `contractorContext`, while `get_contractor_market` applies the standing/booking adjustment. `[source-verified]` (`markets.ts:250–269` vs `machinery.ts:553–560`).

## Verdict
Booking/window/capacity math: **pass** (overlap and multi-week charging fixed). Wire code and quote parity: **gap**.
