# Stage 3 — Seasonal capacity windows

## Verdict

**Partially functional** (source-verified). The seeded pool, Gaussian booked
share and rate curve are implemented and visible; the capacity scan cannot
jointly satisfy capacity and the soil-temperature gate (F-05), and the scan
horizon is 8 weeks (F-07).

## Scope

Verify the 20-crew-day weekly pool × 0.85–1.15, the Gaussian demand around
peak week 6 with 3-week spread, the booked-share visibility before committing,
`CONTRACTOR_UNAVAILABLE` at exhaustion, the price-can't-buy-crew-days rule,
and whether a scan can find a week satisfying both capacity and soil
temperature.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Seeded pool | `contractor-capacity.ts#contractorPoolCrewDays` (line 162) | `max(1, round(20 * (0.85 + 0.3 * draw)))` → 17..23 crew-days/week; drawn on `contractors` stream keyed by service/week/year | source-verified |
| Booked share | `contractor-capacity.ts#contractorBookedShare` (line 191) | `exp(-0.5 * ((week - 6)/3)^2) * (0.55 + 0.45 * noise)` clamped 0..1 | source-verified |
| Rate curve | `commercial-helpers.ts#contractorRate` (line 16) | `min(2800 * 2.5, ceil((2800 * (1 + 1.5 * booked²))/10)*10)`; ceiling 7000¢/acre; throws if remaining ≤ 0 (guarded by all public callers) | source-verified |
| Quote publication | `machinery.ts#contractorMarketView` (line 446), `get_machinery_status`, `get_contractor_market`, `observe-views.ts#drillWeeks` | 8 weeks of `poolCrewDays`, `seededBookedCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`, `index` | source-verified |
| Peak exhaustion | `contractor-capacity.ts#bookContractor` (line 448) + `hire-contractor.ts` lines 600–660 | When a week has fewer free crew-days than required, returns `CONTRACTOR_UNAVAILABLE` with a notice and `nextAvailableWeek` | source-verified |
| Price can't create capacity | `bookContractor` lines 397–403, 426–446 | `offeredRateCents` is validated then ignored for capacity; only status/echo | source-verified |
| Scan (capacity) | `contractor-capacity.ts#nextWeekWithCapacity*` (lines 257, 274) | Returns first week with capacity ≥ crewDays; **no soil-temperature predicate** | source-verified |
| Soil gate | `registry-work-order-planting.ts#plantingSeedbedAssessment` (line 215) | Cold soil reduces `predictedSeedQuality` and can zero the stand (`COLD_SEEDBED_ZERO_YIELD`); not consulted by any scan | source-verified |
| Price/season visibility | `get_machinery_status` `contractor.quotes[].weeks`, `get_contractor_market` `quotes[].weeks`, observation `contractor.quotes.drill.weeks` | Peak week (`PEAK_WEEK.drill = 6`) published in observation; booked share published before booking | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Pool is 20 base × 0.85–1.15, per service/week | source-verified | `contractorPoolCrewDays` |
| Booked share is a Gaussian around week 6, sigma 3 | source-verified | `contractorBookedShare` |
| Rate curve and ceiling match the spec | source-verified | `contractorRate` |
| Booked share visible before committing | source-verified | `contractorMarketView` + observation |
| Peak exhaustion is a typed `CONTRACTOR_UNAVAILABLE` | source-verified | `bookContractor` + handler |
| Price cannot buy crew-days | source-verified | `bookContractor` |
| Scan finds a slot satisfying capacity **and** soil gate | **no** — capacity only | F-05 |
| Scan horizon is 9 weeks | **no** — 8 weeks | F-07 |

## Findings

- **F-05 (Medium):** capacity scans ignore the field's soil-temperature and the
  crop's planting window; `nextAvailableWeek` can send an agent to a cold week.
- **F-07 (Low):** every scan is 8 weeks (current..+7); prompt says 9.

## Notes

- Too early vs too late is modelled only through the live `plant_field`
  seedbed/frost gates and GDD; a hire with no suitable week remains an explicit
  `CONTRACTOR_UNAVAILABLE` refusal.

