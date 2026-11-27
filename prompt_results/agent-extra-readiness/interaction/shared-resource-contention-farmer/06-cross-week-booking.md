# Stage 6 — Cross-week booking

Each week's pool must be tracked independently, with no stale availability freeing committed days.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity` — per-week pool with seasonal peaks.

## Source-verified

- `contractorPoolCrewDays` and `contractorBookedShare` are keyed by `weekIndex` (and `yearIndex`), so each week has an independent seeded pool and NPC booked share (`contractor-capacity.ts:121-142, 150-175`).
- `bookedCrewDaysForWeek` groups the farm's own scheduled bookings by `weekIndex` derived from `dueDay` (`machinery.ts:500-509`), so a booking in week 5 does not reduce week 12's availability.
- `nextWeekWithCapacityFor` checks each candidate week's *physical* free crew-days against the requested size (`contractor-capacity.ts:250-258`), so the hint cannot point at a week that will refuse the same request.

## Gap

`bookedCrewDaysForWeek` compares `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (`machinery.ts:505-506`). A booking made now for a **later year** is invisible when the same future week is quoted from the current year, because `contractorContext` always uses the current year for the equality check. Cross-week within a year is correct; cross-year is not (F1).

## Verdict

**Partially functional.** Per-week independence holds; future-year commitments can be double-booked against the same seeded pool.
