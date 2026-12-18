# Stage 3 - Best and worst time to hire: seasonal capacity windows

**Gate (Reachable):** the agent can see the booked share before week 30; an early booking into a low-share week gives real capacity; a late booking at peak either finds remaining capacity or fails with `CONTRACTOR_UNAVAILABLE` rather than an invisible queue; maturity and capacity are reconciled in one decision.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Seeded weekly pool, 24 base x 0.85-1.15 | `contractorPoolCrewDays` draws `uniform(seed,'contractors',year*365+week*7,rngPhaseCoordinate(year,'Morning',service,week),0)` and returns `max(1, round(24*(0.85+0.3*draw)))` = 20-28 crew-days (`contractor-capacity.ts:142-163`) | source-verified |
| Gaussian demand around peak week 30 | `contractorBookedShare` = `exp(-0.5*((week-30)/3)^2) * (0.55+0.45*noise)` clamped 0..1 (`contractor-capacity.ts:171-196`) | source-verified |
| Peak-week arithmetic | At week 30 the seasonal term is 1, so booked share is 0.55-1.00 and remaining capacity is 0-45%; at week 27 it is ~0.33-0.61 booked (39-67% remaining); at week 20 it is <1% booked | source-verified (arithmetic) |
| Starvation is possible at peak | Remaining can round to 0 crew-days, `bookContractor` returns `CONTRACTOR_UNAVAILABLE` (`contractor-capacity.ts:401-435`) | source-verified |
| Early week has real capacity | Off-peak booked share is near zero, so the pool is near full; the booking gate reads the same quote | source-verified |
| Visibility is 8 weeks | `contractorMarketView(state, seed, 8)` (`machinery.ts:659`), `get_contractor_market` `weekCount = 8` (`machinery.ts:1955-1959`), observation `harvestWeeks` length 8 (`observe-views.ts:5570-5607`) | source-verified |
| Late booking has no invisible queue | Failure returns the code and a `nextAvailableWeek` candidate (`hire-contractor.ts:558-579`, `:726-747`) | source-verified |
| Maturity and capacity in one view | Observation booking rows carry `standStage`, `enablingTool`, `remainingCapacityPct` (`observe-views.ts:5431-5505`); harvest quote block carries `peakWeek` and `nextWeekWithCapacity` (`:5745-5752`) | source-verified |
| Booked share in the pool readouts | `crewPoolStatus` publishes seeded pool/booked share per service (`src/farmbench/engine/workforce.ts:1241-1283`) but not this farm's bookings or standing | source-verified |

## Trace

- **Tool/schema:** `get_machinery_status`, `get_contractor_market`, `get_contractor_rate`, `get_shared_market`, `hire_contractor`.
- **Registration/availability predicate:** read tools phase `'*'`; hire M/A/E and external labour allowed.
- **Handler:** `contractorMarketView`, `sharedMarketReport`, `crewPoolStatus`, `bookContractor`.
- **Engine mutation:** booking into `scheduled[]`; no pool state is written (the pool is a pure seeded function).
- **Scheduler/Night caller:** no scheduler involvement; the booking is settled in the labor Night pass.
- **Persisted state/invariants:** `scheduled[]` bookings are the only persisted drawdown; the seeded pool itself is stateless.
- **Observation:** `contractor.quotes.combineHarvest` (8 weeks, peakWeek, nextWeekWithCapacity) and booking rows.
- **Ledger/NAV settlement:** none in this stage beyond the locked booking liability.
- **Exact source symbols:** `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `nextWeekWithCapacity`.
- **Evidence class:** source-verified.

## Assessment

Partial. The capacity model is coherent: a seeded pool, a peak-week demand bell, and a price curve that rises as the pool empties; a peak-week hire can legitimately fail at 0% while an early week is plentiful. What an agent cannot do is plan the week-30 window from before week 22 - the horizon is 8 weeks (CCH-L1), so "too early" and "too late" cannot both be evaluated against the same quote. The observation also publishes `combineHarvest.nextWeekWithCapacity` from a percentage-only scan (`observe-views.ts:5604-5607`) while every other service uses the crew-day-aware `nextWeekWithCapacityFor`, so the harvest hint can name a week with no room for even one crew-day (CCH-M11). `crewPoolStatus` shows seeded-only capacity (CCH-M9), and there is no dedicated combine-harvest booking alert (CCH-M8).
