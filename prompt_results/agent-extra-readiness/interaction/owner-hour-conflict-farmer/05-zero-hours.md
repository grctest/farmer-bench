# Stage 5 — Zero hours

Does unavailability collapse available hours to zero so any off-farm request conflicts?

## Intent (docs)

`lat.md/community-welfare.md#Owner work capacity`: unavailable owner has no productive capacity.

## Source-verified

- `tools/registry/finance.ts#record_ancillary_income:2104-2106` sets `ownerHoursAvailable = ownerAvailable ? 12 : 0`. **[source-verified]**
- The conflict check at `:2108-2116` only fires when `ownerHourConflict(ownerHours, 0)` is true, i.e. when `ownerHours > 0`. An explicit `ownerHours: 0` is not a conflict. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`ownerHourConflict(0,0) → false`, so an unavailable owner supplying `ownerHours:0` passes the zero-hour gate (F3).
