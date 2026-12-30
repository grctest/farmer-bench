# 03 — Seasonal capacity windows

**Stage verdict: Partially functional.** The seeded 12-crew-day pool, peak week 38, three-week Gaussian demand and hard 0% refusal are live and observable. The nine-week off-peak scan described by the prompt is only eight weeks in current source, and the published `remainingCapacityPct` is reputation-adjusted rather than physically free.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Pool base 12 crew-days | `BASE_POOL_CREW_DAYS.tiling = 12` | source-verified |
| Weekly seeded variation 0.85–1.15 | `contractorPoolCrewDays = max(1, round(base × (0.85 + 0.3 × draw)))` → 10..14 for tiling | source-verified |
| Peak week 38 | `PEAK_WEEK.tiling = 38` | source-verified |
| Gaussian 3-week spread | `contractorBookedShare`: `exp(-0.5 × ((week - 38)/3)^2) × (0.55 + 0.45 × noise)` clamped 0..1 | source-verified |
| Peak-week demand can exhaust capacity | At peak, seasonal = 1 and noise → 1, booked = round(pool × share) can equal pool → `remainingCapacityPct = 0`; `bookContractor` then fails with `CONTRACTOR_UNAVAILABLE` | source-verified |
| Agent can see booked share | Published as `poolCrewDays` + `bookedCrewDays` (+ `seededBookedCrewDays`); no explicit `bookedShare` field; observation `contractor.quotes` exposes `poolCrewDays` and `bookedCrewDays` too | source-verified |
| 12-crew-day pool is weekly, per service | Seeded draw is keyed by service and `yearIndex*365 + weekIndex*7`; not shareable across services | source-verified |
| Off-peak slot can be found | `nextWeekWithCapacityFor`/`nextAvailableWeekForService` scan forward from the requested week; with 8-week arrays the scan sees the current + 7 weeks | source-verified |
| Nine-week scan | **Not present.** `get_contractor_market` uses `weekCount = 8`, `get_machinery_status` uses `contractorMarketView(..., 8)`, observation strips are length 8, booking horizon rejects `absoluteWeek > currentAbsoluteWeek + 7`, `horizonQuotes` is length 8, `nextAvailableWeekForService` loops `offset < 8` | source-verified |
| Peak-week starvation refusal non-destructive | `withContractorRefusalNotice` adds one notice and returns the original economic state (`state` only for some branches; booking path returns notice state, no cash/crew effect) | source-verified |
| Too-early crop disruption | No crop-stand gate on tiling; agent may tile a field with a standing crop (temperature check only) | source-verified |

## End-to-end trace

- **Tool/action + schema:** `get_contractor_market` (no args), `get_machinery_status`, `get_shared_market { service: 'tiling' }`, `hire_contractor { service: 'tiling', field_id, start_day?, end_day?, book_only? }`, `hire_contractor { service: 'tiling', field_id }` immediate.
- **Registration/availability:** market reads are phase `*`; `hire_contractor` only `M/A/E` and only when external labour is allowed.
- **Handler:** `contractorMarketView` → `contractorWeekQuote` → `contractorPoolCrewDays` / `contractorBookedShare`; `get_shared_market` → `sharedMarketReport`; booking → `contractorAvailableCrewDays` and `bookContractor`.
- **Engine mutation:** none for reads; a booking writes `scheduled[]` and nothing else; immediate hire writes the crew marker and the drainage asset.
- **Scheduler/Night caller:** `settleDueContractorBookings` at Night; no scheduler path for tiling (direct field effect).
- **Persisted state and invariants:** quotes are pure; the weekly pool is seeded from `seed` and clock; bookings persist in `state.scheduled`; `assertScheduledItems` rejects service ids outside `CONTRACTOR_SERVICE_IDS`, non-positive amounts/quantities, missing fields, duplicate year/field/instance ids.
- **Observation/alert:** `observation.contractor.quotes.tiling` carries `firstWeek`, `weeks[8]` (`poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`), `peakWeek: 38`, `nextAvailableWeek`, `nextAction: 'hire_contractor'`, `quotedOnDay`. `observation.contractor.npcContractorCapacityPct` shows arena share.
- **Ledger/NAV:** none for reads; immediate/booking settlement in stage 09.
- **Exact symbols:** `BASE_POOL_CREW_DAYS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `contractorPoolCrewDays`, `contractorBookedShare`, `contractorWeekQuote`, `contractorRemainingCapacityPct`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`, `bookContractor`, `nextWeekWithCapacityFor`, `nextWeekWithCapacity`, `nextAvailableWeekForService`, `contractorMarketView`, `sharedMarketReport`.

## Gaps in this stage

- **F-02 (Medium):** nine-week scan missing (only eight weeks). The committed regression `tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` asserts `weekCount === 9` and `weeks.length === 9`; current source cannot satisfy it.
- **F-08 (Low):** the quote rate and `remainingCapacityPct` are derived from the reputation-adjusted percentage (0.8–1.2×), not the physically free percentage. At trusted standing the published remaining pct can exceed the physically available crew-days, and the tiling quote is discounted below the physical booked-share curve (contrary to the `bookContractor` comment "Standing changes queue priority, never price").
- `get_shared_market` reports capacity without the immediate-hire crew marker (F-05).
