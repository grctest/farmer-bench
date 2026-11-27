# Stage 2 — Pool baseline

`contractorPoolCrewDays` must reflect the true currently available shared pool for the week.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity` — the pool is physical and cannot be bought away.

## Source-verified

- `engine/contractor-capacity.ts#contractorPoolCrewDays:121-142` derives a seeded per-service/week/year pool: `Math.max(1, Math.round(base × (0.85 + 0.3 × draw)))` using `uniform(seed, 'contractors', yearIndex*365 + weekIndex*7, ...)`, with per-service base from `BASE_POOL_CREW_DAYS:89-99` (12–60 crew-days). It is deterministic and independent of offered price.
- NPC drawdown is a separate deterministic share: `contractorBookedShare:150-175` uses a Gaussian peak around `PEAK_WEEK` (`:73-83`, `:162-164`) and seeded noise clamped to 0..1.
- `contractorWeekQuote:309-342` composes pool and booked share into `bookedCrewDays`, `remainingCapacityPct` and `quotedRateCents`; the agent-specific drawdown is layered on by `contractorAdjustedRemainingPct:424-437`.

## Verdict

**Functional.** The pool is a seeded physical quantity; the authoritative "available now" value is `contractorAdjustedRemainingPct(quote, contractorContext(...))` used by both read and booking paths, not the raw pool alone.
