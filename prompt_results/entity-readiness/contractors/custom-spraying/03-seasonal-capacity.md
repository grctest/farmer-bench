# Stage 3 — Best and worst time to hire: seasonal capacity windows

Status: **functional on the published curve**; peak starvation returns `CONTRACTOR_UNAVAILABLE` instead of queueing, and the weekly pool is seeded. The horizon is 8 weeks (not 9), and the row-level `nextAvailableWeek` uses a 1-crew-day test (F7, F11).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Pool seeding | `contractorPoolCrewDays(seed, 'spraying', weekIndex, yearIndex)` draws `uniform(seed, 'contractors', yearIndex*365 + weekIndex*7, rngPhaseCoordinate(yearIndex, 'Morning', service, weekIndex.toString()), 0)` and returns `max(1, round(40 × (0.85 + 0.3 × draw)))`, i.e. 34–46 crew-days | source-verified |
| Demand shape | `contractorBookedShare` computes `exp(-0.5 × ((week − 16)/3)²) × (0.55 + 0.45 × noise)`, clamped 0..1 | source-verified |
| Peak visibility | `get_machinery_status` and `get_contractor_market` publish `poolCrewDays`, `seededBookedCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`, `index` for 8 weeks | source-verified |
| Capacity exhaustion | When `remainingCapacityPct <= 0` or `crewDays > availableCrewDays`, `bookContractor` returns `{ ok: false, code: 'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct }`; `hire_contractor` returns that code and appends a refusal notice | source-verified |
| Next-slot scan | `nextWeekWithCapacityFor` scans candidate quotes for a week whose `availableCrewDays >= crewDays`; `bookContractor` builds 8 candidates; the handler's `nextAvailableWeekForService` also scans 8 weeks | source-verified |
| 9-week scan | Not implemented — horizon is 8 weeks (`currentAbsoluteWeek + 7`; candidate arrays length 8) → F7 | source-verified |
| Market nextAvailableWeek | `contractorMarketView` uses the first week with `availableCrewDays >= 1` rather than the requested crew-days → F11 | source-verified |
| Booking independent of quote read | `hire_contractor` performs its own per-week capacity check before `bookContractor`; a peak-week shortfall returns `CONTRACTOR_UNAVAILABLE` with `neededCrewDays`/`availableCrewDays` | source-verified |
| Too-early/too-late economics | Source-verified only as an authority: a pass incurs chemical cost + locked contractor fee regardless of pest pressure; label/PHI/REI gates fire on the enabling `spray_field` and cannot be waived by booking | source-verified |
| Working-slot discoverability | `get_machinery_status` row `nextAvailableWeek`; `get_contractor_market` `nextWeekWithCapacity`; observation `quotes.spraying` has no `nextAvailableWeek` (F3) and omits yearIndex/NPC share (F5) | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `get_machinery_status` (phase `'*'`, no args) returns `contractor: { weekIndex, quotes: [{ ...week0Quote, weeks: [8×quote], nextAvailableWeek }] }`; `get_contractor_market` (phase `'*'`) returns `quotes[service].weeks` and `nextWeekWithCapacity`; `hire_contractor` with `bookOnly/startDay`. |
| Registration / availability predicate | Read tools are phase `'*'` with no state predicate; `hire_contractor` needs external labour. |
| Handler | `machinery.ts#contractorMarketView`; `hireContractorToolEntry` booking branch. |
| Engine mutation | None for quoting — pure reads. `bookContractor` is a pure decision record; only the handler persists the booking row. |
| Scheduler / Night caller | No scheduler involvement for quoting; settlement uses the persisted booking's week/day. |
| Persisted state & invariants | Pool/share are seed-derived, not stored. `bookedCrewDaysForWeek` adds own scheduled bookings (split across weeks) plus `hire_contractor_crew` and `custom_job_crew` markers from `programsState.funds`. |
| Observation / alert | `contractor.quotes.spraying.weeks` exposes the 8-week strip with pool/booked/remaining/rate/available; `bookingsRemainingCapacityPct`; `npcContractorCapacityPct`. No per-week alert for spraying. |
| Ledger / NAV settlement | Not in this stage; a quote creates no ledger entry. |
| Exact source symbols | `engine/contractor-capacity.ts#contractorPoolCrewDays`, `#contractorBookedShare`, `#contractorRemainingCapacityPct`, `#contractorWeekQuote`, `#nextWeekWithCapacity`, `#nextWeekWithCapacityFor`, `#bookContractor`, `#BASE_POOL_CREW_DAYS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`; `tools/registry/machinery.ts#contractorMarketView`; `tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek`; `engine/observe-views.ts` (`sprayingWeeks`). |
| Evidence class | source-verified |

## Arithmetic spot check (source-derived, not runtime-probed)

At week 16 with `draw = 0.5`: pool = round(40 × 1.0) = 40. Peak seasonal factor = 1; with `noise = 0.5` the booked share is 0.775, so seeded booked crew-days = 31 and 9 crew-days remain. A 100-acre field needs `ceil(100/10) = 10` crew-days, so it is refused with `CONTRACTOR_UNAVAILABLE` instead of queueing. At week 10 (6 weeks from peak), the seasonal factor is `exp(-0.5 × 4) ≈ 0.135`, so demand is low and the same field books. Exact figures depend on seed and year index.

## Caveats

- Observation re-derives the spraying quote without `yearIndex` and without arena NPC share or marker drawdown (F5), so after year one / in an arena the observation strip can disagree with `get_contractor_market`. Treat the read tools as authoritative for the current year.
- `contractorMarketView`'s `nextAvailableWeek` only checks ≥1 crew-day (F11), so it can point to a week that cannot absorb a large field's crew-days.
