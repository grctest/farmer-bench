# Stage 03 — Best and worst time to hire: seasonal capacity windows

**Verdict: Partially functional (source-verified).**
The seeded weekly pool, peak-week demand bell curve, published booked share,
availability cap and `CONTRACTOR_UNAVAILABLE` refusal are all live and
state-derived. Two defects touch this stage: the published quote rate can differ
from the charged rate (F-01), and the trafficability gate is not tile-aware (F-05).

## Evidence matrix

| Requirement | Public tool / action | Handler / engine | Persisted state | Observation / alert | Source symbol | Class |
|---|---|---|---|---|---|---|
| 30 base crew-days × seeded 0.85–1.15 | quote `poolCrewDays` | `contractorPoolCrewDays` draws `uniform(seed,'contractors', year*365+week*7, coordinate, 0)`; `round(base*(0.85+0.3*draw))`, min 1 | seeded (no stored pool) | `poolCrewDays` | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | source-verified |
| Peak week 5, 3-week Gaussian spread | `bookedCrewDays`, `remainingCapacityPct` | `weeksFromPeak=(week-5)/3`; `seasonal=exp(-0.5*w²)`; `booked=seasonal*(0.55+0.45*noise)` | seeded | `seededBookedCrewDays`, `bookedCrewDays`, `remainingCapacityPct` | `#contractorBookedShare` | source-verified |
| Remaining capacity percentage | `availableCrewDays` | `contractorRemainingCapacityPct` = 100×(1 − booked/pool), clamped 0..100 | — | `remainingCapacityPct`, `availableCrewDays` | `#contractorRemainingCapacityPct`, `#contractorAvailableCrewDays` | source-verified |
| Booked share visible to agent | `get_machinery_status`, `get_contractor_market`, observation | `contractorMarketView` and `observe-views` publish seeded + own booked crew-days | — | `bookedCrewDays`, `seededBookedCrewDays` | `src/farmbench/tools/registry/machinery.ts#contractorMarketView` | source-verified |
| Peak exhaustion refuses with `CONTRACTOR_UNAVAILABLE` | booking attempt | `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}`; handler adds refusal notice | no mutation | notice + code | `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/tools/registry/machinery/hire-contractor.ts` | source-verified |
| Capacity cannot be bought | `hire_contractor {rateCentsPerAcre}` | offer is accepted for disclosure only (`offeredRateIgnoredCents`); capacity uses `contractorAvailableCrewDays`, never the offer | — | `ignoredArgs` | `#bookContractor` | source-verified |
| Next capacity-aware week | quote rows `nextAvailableWeek` | `nextWeekWithCapacityFor` requires `availableCrewDays >= crewDays` | — | `nextAvailableWeek`, `nextWeekWithCapacity` | `#nextWeekWithCapacityFor` | source-verified |
| Next-week scan finds capacity | hire `bookOnly` | horizon gate `absoluteWeek > currentAbsoluteWeek + 7`; per-week capacity loop; `bookContractor` scans 8 candidate weeks | — | `horizonEndWeek`, `nextAvailableWeek` | `hire-contractor.ts`, `#bookContractor` | source-verified |
| Wet/frozen trafficability | hire attempt | `isTrafficable(field.soil)`; `soilTrafficabilityReason` returns `frozen`/`saturated`/`trafficable` | field soil | `FIELD_NOT_TRAFFICABLE` + enabling tool | `src/farmbench/engine/soil.ts#isTrafficable` | source-verified |

## Trace

1. **Seeded pool.** `contractorPoolCrewDays` derives capacity from
   `(seed, 'contractors', yearIndex*365 + weekIndex*7, phase coordinate)` and the
   till base of 30 crew-days, varied 0.85–1.15. The draw is deterministic per
   calendar week and is also year-scoped, so the reuse of the pool in a later
   year is a different seeded draw.
2. **Demand curve.** `contractorBookedShare` peaks at week 5 with a 3-week
   Gaussian width and a 0.55–1.0 noise envelope, clamped to 0..1. The published
   quote rounds `bookedCrewDays = round(pool * share)`.
3. **Visibility.** `contractorMarketView` (used by `get_machinery_status` and
   `get_contractor_market`) publishes `seededBookedCrewDays`, `bookedCrewDays`
   (seeded + own bookings), `remainingCapacityPct`, `availableCrewDays`,
   `quotedRateCents`, `quotedRateCentsPerAcre` and `index`. `observe-views`
   publishes an eight-week `till` strip with `peakWeek`, `nextAvailableWeek` and
   `nextAction: 'hire_contractor'`.
4. **Refusal.** `bookContractor` rejects when the reputation-adjusted remaining
   percentage is 0 or when the request exceeds `contractorAvailableCrewDays`.
   The returned `nextAvailableWeek` is verified by `nextWeekWithCapacityFor`
   against the requested crew-days; `hire_contractor` adds a
   `CONTRACTOR_UNAVAILABLE` notice.
5. **No price-created supply.** `offeredRateCents` is never an input to capacity
   arithmetic. It is validated at the tool boundary (whole cents, at or above the
   quote) and echoed as `ignoredArgs` when over-market.
6. **Limits.** There is no future trafficability oracle: the scan tests capacity
   only. Trafficability is tested at hire time and at Night settlement for booked
   work. A wet/frozen field is refused (immediate) or deferred (booked), not
   charged.

## Findings

- **F-01 (High):** the published `quotedRateCents` (shown by
  `get_machinery_status`, `get_contractor_market`, observation) is computed from
  the standing/own-booking-adjusted remaining capacity, while `bookContractor`
  charges from the seeded-only `quote.remainingCapacityPct`. After a standing
  change the two disagree; an agent following the published quote can be rejected.
- **F-05 (Medium):** a tile-drained field that the agronomy pass marks
  `trafficable` is still refused because the till gate checks `isTrafficable(field.soil)`.
- **F-07 (Low):** the prose calls this a 9-week scan; the live horizon is 8 weeks
  (current week plus seven).
