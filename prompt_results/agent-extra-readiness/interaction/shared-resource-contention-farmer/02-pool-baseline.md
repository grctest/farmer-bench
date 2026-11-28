# Stage 2 — Pool baseline

Does `contractorPoolCrewDays` reflect the authoritative shared pool for the week?

## Intent (docs)

`lat.md/machinery-labor.md#...`: `BASE_POOL_CREW_DAYS` (24 combining, 40 spraying, 60 hauling, 12 tiling) varies 0.85–1.15 on a seeded weekly draw.

## Source-verified

- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays:121-142` derives a `uniform(seed,'contractors', yearIndex*365 + weekIndex*7, ...)` draw and returns `max(1, round(base * (0.85 + 0.3*draw)))`. **[source-verified]**
- `contractorWeekQuote:308-330` combines that pool with `contractorBookedShare` to produce the remaining % and rate; `bookContractor:352-415` uses the same quote. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`contractorPoolCrewDays('1','combine_harvest',5,0) → 23`; `('1','combine_harvest',5,1) → 23`; quote for week 5 → `{poolCrewDays:23, bookedCrewDays:0, remainingCapacityPct:100, quotedRateCents:3500}`.
