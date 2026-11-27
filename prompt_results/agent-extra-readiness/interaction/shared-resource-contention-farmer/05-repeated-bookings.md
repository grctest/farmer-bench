# Stage 5 — Repeated bookings

Repeated bookings in one week must be bounded by remaining pool rather than oversubscribing it.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity` — shared pool, non-oversubscribable.

## Source-verified

- After each successful booking the scheduled row's `quantity` is added by `bookedCrewDaysForWeek` (`machinery.ts:500-509`) to `options.bookedCrewDays` in the next `contractorContext` (`:519`).
- `bookContractor` caps available crew-days by `physicalFreePct` built from that accumulated drawdown (`contractor-capacity.ts:372-379`), so a second booking whose `crewDays` exceeds the free days fails with `CONTRACTOR_UNAVAILABLE` and a `nextAvailableWeek` computed by physically checking the next nine weeks (``:400-414`, `nextWeekWithCapacityFor:238-260`).
- The tool rejects with `CONTRACTOR_UNAVAILABLE` and a refusal notice (`machinery.ts:2483-2496`) without writing a scheduled row, so no oversubscription occurs.

## Verdict

**Functional.** Repeated same-week bookings are bounded by the physically free crew-days, and the suggested next week is checked against the same constraint rather than just a positive percentage.
