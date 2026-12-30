# Stage 03 — Best and worst time to hire: seasonal capacity windows

**Stage verdict:** Partial (source-verified). The seeded weekly pool, peak-week
Gaussian demand, price-independent capacity gate and exhaustion path are live;
the booking surface is 8 weeks (not 9) and has no curing-window join (CB-AUD-05).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`, `#contractorBookedShare`, `#contractorWeekQuote`, `#regionalContractorIndex`, `#nextWeekWithCapacityFor`; published through `contractorMarketView` and `get_contractor_market` (weekCount 8). | source-verified |
| Reachable | `hire_contractor` accepts `startDay`/`bookOnly` for a future week up to `currentWeek + 7`; the handler pre-checks every week of a multi-week window with `contractorAvailableCrewDays`; `bookContractor` rejects when capacity is insufficient. | source-verified |
| Executed | `src/farmbench/engine/contractor-capacity.ts#bookContractor` computes `remainingCapacityPct` and `availableCrewDays` before accepting; a higher `offeredRateCents` is carried only as `offeredRateIgnoredCents`. | source-verified |
| Effective | Pool is `30 × (0.85–1.15)` for baling; `PEAK_WEEK.baling = 24`, `SEASON_SPREAD_WEEKS = 3`; `contractorBookedShare` = `exp(-0.5 × ((week-24)/3)²) × (0.55 + 0.45 × noise)`, clamped 0..1. | source-verified (source arithmetic) |
| Observable | Quote rows expose `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`, `index`; `nextAvailableWeek` is published by `get_machinery_status`/`get_contractor_market`; `CONTRACTOR_UNAVAILABLE` returns a notice with `nextAvailableWeek`. | source-verified |
| Recoverable | A failed booking returns the specific `CONTRACTOR_UNAVAILABLE` code plus the next week that can absorb `crewDays` (`nextWeekWithCapacityFor`) and an enabling hint `get_contractor_market`; state is unchanged. | source-verified |
| Repeatable | Pool and share draws are keyed by `(seed, 'contractors', yearIndex*365+week*7, rngPhaseCoordinate)`, so they are stable per week/year. | source-verified |

## Source-derived arithmetic (no runtime claim)

- Baling pool range: `Math.round(30 × (0.85 + 0.30 × u))` for `u ∈ [0,1)` →
  `26..35` crew-days.
- Week 24 booked share: `seasonal = 1`, `noise ∈ [0,1)` → share
  `0.55..1.0` (strictly `<1`), so remaining share is `0..45%`; by mid-season
  a 30-crew-day pool typically has ≈`0–16` free crew-days. A 100-acre field
  needs `max(1, ceil(100/10)) = 10` crew-days, so at week 24 many seeds
  exhaust immediately.
- `contractorRate` at `remainingCapacityPct <= 0` throws
  `RangeError('CONTRACTOR_UNAVAILABLE')`; every live caller guards the call
  (`contractorWeekQuote`, `contractorMarketView`, `publishedRatePerAcreCents`)
  so a 0%-capacity quote publishes `0` and the booking path returns
  `CONTRACTOR_UNAVAILABLE` rather than crashing.
- Price cannot buy capacity: `bookContractor` computes capacity from
  `contractorPoolCrewDays` and `contractorBookedShare` only; it validates
  `offeredRateCents` for type/non-negativity and never uses it as a capacity
  input.

## Booking scan: what is actually 8 weeks

- `get_machinery_status`: `contractorMarketView(state, seed, 8)`.
- `get_contractor_market`: `weekCount = 8`.
- `get_shared_market`: `length: 8` service weeks.
- `hire_contractor` horizon: `absoluteWeek > currentAbsoluteWeek + 7` returns
  `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek: currentWeek + 8`.
- The prompt's "9-week-ahead scan through `nextWeekWithCapacity`" is not the
  implementation. The live booking scan is
  `nextWeekWithCapacityFor` over `candidateQuotes = Array.from({length: 8})`
  in `bookContractor`; `nextWeekWithCapacity` is used only for the harvest
  hint in `observe-views.ts`. `lat.md/tests/unit-root.md` pins the eight-week
  surface.

## Timing reality (farmer responsibility)

- Too early would mean baling before the swath cures. The hire does not
  inspect the swath; the live quality gate is `baleForage`:
  `windrow.status !== 'ready'` (unless salvage) → `PREREQUISITE`,
  `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22) →
  `WET_BALING_COMBUSTION_RISK`.
- Too late means rain/field loss: `advanceForageNight` cures windrows with
  `drought/drying − rain` steps (`cureWindrowDay`), adds `rainHits` and
  quality loss; `projectForageWindrows` publishes `daysToBaleWindow` and
  `rainRiskDays` in the observation's `forage.windrows`.
- There is no joint query that intersects the 8-week crew capacity strip with
  `daysToBaleWindow`; the agent must read both `contractor.quotes.baling` and
  `forage.windrows` and align them manually (CB-AUD-05).

## Failure and recovery

- Peak exhaustion: `bookContractor` returns `ok:false, code:'CONTRACTOR_UNAVAILABLE'`.
  The handler attaches `withContractorRefusalNotice` and returns
  `nextAvailableWeek` via `nextAvailableWeekForService` (uses
  `contractorAvailableCrewDays`). No state mutation beyond the notice.
- Multi-week window shortage: the pre-check loop returns the first failing
  week with `neededCrewDays` / `availableCrewDays`; later weeks are not booked.
- 0% remaining: `CONTRACTOR_UNAVAILABLE`; no ledger or scheduled item change.
- Recovery: `get_contractor_market` → choose another week or reduce field
  acres; `cancel_contractor_booking` for a locked booking; `manage_forage` for
  baling itself.

## Findings escalated

- CB-AUD-05 (Medium): no curing-window join or swath prerequisite on the
  baling booking.
- CB-AUD-04 (Medium): honoured bookings free their crew-days at Night
  settlement for the rest of the week.
