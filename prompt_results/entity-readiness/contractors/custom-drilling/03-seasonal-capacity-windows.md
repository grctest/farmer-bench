# Stage 3 — Best and worst time to hire: seasonal capacity windows

Run basis: see [README.md](README.md). Pool and share values below are source-derived arithmetic, not
fixed-seed draws; **not runtime-probed**.

## Verdict: Partial

The seasonal model is present and drill-specific: peak week 6, a 3-week Gaussian spread, and a weekly
pool of 20 × 0.85–1.15 (17–23 crew-days after rounding). The booked share is published before a
commitment and a fully booked week returns `CONTRACTOR_UNAVAILABLE`. The specified nine-week scan and
any soil-temperature input to the scan are missing, and the observation's drill `nextAvailableWeek`
does not include the farm's own bookings.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| Peak week 6 | `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK.drill = 6` | source-verified | Pass |
| 3-week Gaussian spread | `#contractorBookedShare`: `weeksFromPeak = (week - PEAK_WEEK)/SEASON_SPREAD_WEEKS`, `Math.exp(-0.5w²)` | source-verified | Pass |
| 20 base crew-days × 0.85–1.15 | `#contractorPoolCrewDays`: `max(1, round(base*(0.85+0.3*draw)))` | source-verified | Pass |
| Booked share is visible before committing | `src/farmbench/tools/registry/machinery.ts#contractorMarketView` rows publish `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`; the hire response echoes `remainingCapacityPct` | source-verified | Pass |
| Peak exhaustion returns `CONTRACTOR_UNAVAILABLE` | `#bookContractor` fails when `remainingCapacityPct <= 0` or `crewDays > availableCrewDays`; handler maps it to code `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` | source-verified | Pass (reachable; share alone is < 1 at peak, so it needs high noise or own bookings) |
| Price cannot buy crew-days the pool lacks | `bookContractor` never reads `offeredRateCents`; `contractorAvailableCrewDays` caps at physical free days | source-verified | Pass |
| Nine-week-ahead booking scan | `src/farmbench/tools/registry/machinery/hire-contractor.ts` horizon check `startWeek > currentWeek + 7`; `#bookContractor` builds `Array.from({length: 8})`; `nextAvailableWeekForService` loops `offset < 8` | source-verified | **Fail** — see CD-06 |
| Scan satisfies capacity **and** soil-temperature gate | the hire path never reads `field.soil.temperatureC`; soil temperature is only assessed later inside `plant_field` (`plantingSeedbedAssessment`) | source-verified | **Fail (no integration)** — see CD-11 |
| Too early = cold soil / too late = lost GDD | `plantingSeedbedAssessment` (`cold_seedbed` warning, `predictedSeedQuality`), `coldGerminationMinC`; calibrated planting yield factor in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified | Pass (priced in `plant_field`, not in booking) |
| Observation drill `nextAvailableWeek` reflects own bookings | `src/farmbench/engine/observe-views.ts` calls `nextWeekWithCapacityFor(drillWeeks, 0, 1, {contractorScore})` with no `bookedCrewDays` | source-verified | **Fail** — see CD-08 |

## Source-derived arithmetic (no RNG evaluated)

- Pool: `round(20 × (0.85 + 0.3d))`, `d ∈ [0,1)` → smallest 17, largest 23.
- Booked share: `clamp(e^{-0.5((w-6)/3)^2} × (0.55 + 0.45n), 0, 1)`.
  - Week 6: share ∈ [0.55, 1) → booked ≈ 55–99.9% of pool.
  - Week 3 or 9 (one spread): seasonal = e^-0.5 ≈ 0.607 → share ≈ 0.33–0.61.
  - Week 0: seasonal = e^-2 ≈ 0.135 → share ≈ 0.07–0.14.
- Drill rate: `min(7000, ceil(2800 × (1 + 1.5 × b²)/10) × 10)`.
  - b = 0 → 2,800; b = 0.5 → 3,850; b = 0.775 → 5,490; b = 0.95 → 6,720; b = 1 → 7,000.
- Therefore the spring window is tighter than `plant`'s: same peak week and spread but a 20-day
  pool instead of 30.

## Full trace

1. `get_machinery_status` / `get_contractor_market` → `contractorMarketView` → for each of the nine
   services and eight weeks: `contractorWeekQuote` (pool, seeded booked, remaining, rate, index).
2. `hire_contractor` (future window) → `bookContractor(weekIndex = startWeek)` → quote for that week,
   `contractorAdjustedRemainingPct` applies own bookings + standing, `contractorAvailableCrewDays`
   caps at physical free days; success only when requested crew-days fit.
3. Failure → `CONTRACTOR_UNAVAILABLE` notice + data `nextAvailableWeek` from an eight-week scan.
4. `plant_field` later re-checks the real soil temperature and frost gate; a cold seedbed reduces
   `predictedSeedQuality` and warns, and is only refused at zero predicted quality.
5. Persisted: nothing seasonal is stored; the quote is recomputed from `(seed, service, week, year)`.

## Findings

- CD-06 (Medium): eight-week horizon instead of nine.
- CD-08 (Medium): drill `nextAvailableWeek` ignores own bookings in observation.
- CD-11 (Medium): no soil-temperature or plantability input at booking time.
- CD-05 (Medium): standing shifts the rate, not just the capacity.
