# Stage 5 — Repeated bookings

Are additional bookings in the same week bounded by the remaining pool rather than oversubscribing it?

## Intent (docs)

`lat.md/machinery-labor.md#...`: offering more cannot create crews; at 0% remaining the call fails regardless of price.

## Source-verified

- `bookContractor:369-383` computes `availableCrewDays` from both `contractorAdjustedRemainingPct` (standing-boosted) and `physicalFreePct` (pool minus `bookedCrewDays`), taking the `Math.min` (`:377-382`). A request larger than the remaining days returns `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek`. **[source-verified]**
- The tool passes accumulated `bookedCrewDays` from `contractorContext`; repeated calls in one week therefore shrink availability. **[source-verified]**

## Verdict

**Works within the booking year.** Cross-year repeat bookings can double-count against the same seeded pool (F1).
