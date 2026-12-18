# Stage 3 - Best and worst time to hire: seasonal capacity windows

**Gate:** peak week 6 with a 3-week Gaussian spread and 30 base crew-days × 0.85-1.15 concentrates demand at the optimum planting date; booked share is visible before committing; peak exhaustion returns `CONTRACTOR_UNAVAILABLE`; the 9-week scan can find a slot that satisfies both capacity and the soil-temperature gate.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 3.1 | Peak week and spread are the published values | `PEAK_WEEK.plant = 6`; `SEASON_SPREAD_WEEKS = 3` (`src/farmbench/engine/contractor-capacity.ts:94-107`) | source-verified |
| 3.2 | Demand is a seeded Gaussian around the peak | `weeksFromPeak = (week - PEAK_WEEK)/SEASON_SPREAD_WEEKS`; `seasonal = exp(-0.5*weeksFromPeak²)`; `booked = seasonal*(0.55+0.45*noise)` clamped 0..1 (`contractor-capacity.ts:171-196`) | source-verified |
| 3.3 | The pool is 30 × 0.85-1.15 | `BASE_POOL_CREW_DAYS.plant = 30`; `max(1, round(30*(0.85+0.3*draw)))` (`contractor-capacity.ts:110-120, 142-163`) | source-verified |
| 3.4 | Booked share and remaining crew-days are visible before committing | `get_machinery_status` quote rows (`src/farmbench/tools/registry/machinery.ts:448-498, 659-670`); `get_contractor_market` (`machinery.ts:1946-1980`); `get_shared_market` (`src/farmbench/tools/registry/foundation.ts:915-1012`); observation `quotes.plant` (`src/farmbench/engine/observe-views.ts:5644-5679, 5761-5768`) | source-verified |
| 3.5 | Exhaustion returns `CONTRACTOR_UNAVAILABLE` | `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` when `remainingCapacityPct <= 0` or `crewDays > availableCrewDays` (`contractor-capacity.ts:401-435`); the hire tool maps it to the same code plus a notice (`hire-contractor.ts:558-579, 726-747`) | source-verified |
| 3.6 | Full exhaustion is reachable despite `booked < 1` | `bookedCrewDays = round(pool * share)` (`contractor-capacity.ts:335-337`); with share close to 1 the rounded booked can equal the pool, so remaining is exactly 0 | source-verified (arithmetic) |
| 3.7 | The booking scan is 8 weeks, not 9 | `bookContractor` scans 8 candidate quotes (`contractor-capacity.ts:420-429`); `nextAvailableWeekForService` loops offsets 0..7 (`hire-contractor.ts:172-197`); the written horizon refuses `startWeek > currentWeek + 7` (`hire-contractor.ts:503-538`); `nextWeekWithCapacity` only scans the array it is given (`contractor-capacity.ts:237-248`) | source-verified (finding CP-17) |
| 3.8 | The scan does not consider the soil-temperature gate | `contractorWeekQuote`/`bookContractor` read only seed, service, week and booking context (`contractor-capacity.ts:323-436`); soil temperature and frost are read inside `plant_field` (`registry-work-order-planting.ts:1442-1465, 1549-1566`, `plantingFrostAssessment` 170-206) | source-verified |
| 3.9 | Peak week 6 aligns with spring grain but precedes the corn/soybean optima | Week 6 is run days 43-49, i.e. Jan DOY 102-108 (`janDayOfYearFromRunDay = runDay + 59` on the March-1 year). Calibrated optima: corn 110-125 (run 51-66, weeks 7-9), corn_early 105-125 (run 46-66), spring grain 91-115 (run 32-56, weeks 4-7), soybean 140-156 (run 81-97, weeks 11-13) (`src/farmbench/engine/timing-curves.ts:309-384`; calendar in `src/farmbench/core/calendar.ts`) | source-verified (finding CP-11) |

## Full trace

- **Public tool / action / schema:** `get_machinery_status` (read all phases), `get_contractor_market` (read all phases), `get_shared_market { service?: 'till'|'plant'|'combine_harvest'|'spraying'|'hauling'|'trucking'|'tiling' }`, `hire_contractor { service:'plant', startDay, ... }`.
- **Registration / availability predicate:** all in `machineryToolEntries`; hire is M/A/E and `externalLaborAllowed`.
- **Handler:** `contractorMarketView` (`machinery.ts:448-498`), `sharedMarketReport` (`foundation.ts:915-1012`), `hireContractorToolEntry.invoke` booking branch (`hire-contractor.ts:379-713`).
- **Engine mutation:** booking only; no field mutation.
- **Scheduler / Night caller:** none for the quote; the booking is settled at Night (stage 9).
- **Persisted state / invariants:** `scheduled` booking with `weekIndex`, `startDay`/`endDay` in `contractorSpec`; deferrals in `programsState.funds`.
- **Observation / alert:** quote strips and `peakWeek` per service (`observe-views.ts:5761-5768`); plant booking deadline alert (`observe-alerts.ts:2943-2975`).
- **Ledger / NAV settlement:** none at quote time.
- **Exact source symbols:** `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `contractorPoolCrewDays`, `contractorBookedShare`, `contractorWeekQuote`, `bookContractor`, `nextWeekWithCapacity`, `nextWeekWithCapacityFor`, `CALIBRATED_PLANTING_WINDOWS`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The seeded pool, Gaussian demand and exhaustion code are real and the booked share is observable before committing. Two gaps: (a) the capacity scan is an 8-week surface (current week plus seven), not nine, and it is capacity-only - it cannot evaluate the soil-temperature/frost gate, which lives in the enabling `plant_field`; (b) the week-6 demand peak precedes the calibrated corn optimum (weeks 7-9) and is far from soybean (weeks 11-13), so the "worst time to hire" is not the optimum planting date for the main crops, contrary to the stated intent. For a farmer who needs corn in the ground on time, the crunch week is already past when the agronomic window opens. Findings CP-11, CP-12 and CP-17.
