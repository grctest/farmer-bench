# Stage 4 - Booking, lead time and capacity

**Gate:** `bookContractor` scans 9 weeks ahead through `nextWeekWithCapacity`; rejects a nonexistent `fieldId`; rejects phases outside M/A/E; enforces integer acres and `crewDays = max(1, ceil(acres/10))`; a higher offer never creates capacity; 0% remaining is a specific, non-destructive `CONTRACTOR_UNAVAILABLE`; the booking persists week/field/acres/service/locked cost; the enabling `plant_field` consumes the persisted booking rather than caller-forged values.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 4.1 | Nonexistent field is rejected before any booking | `field === undefined` → `UNKNOWN_FIELD` (`hire-contractor.ts:285-288`); energy sites, enterprise-use and till/tile preconditions follow (289-348) | source-verified |
| 4.2 | Phase is M/A/E | Tool entry `phase: 'M/A/E'` (`hire-contractor.ts:205`); a night mutation is rejected by the dispatcher's interactive-clock gate (`src/farmbench/runner/dispatcher.ts:1242-1262`) even though `plant_field` itself is `'*'` | source-verified |
| 4.3 | Acres must be a positive whole number | `typeof requestedAcres !== 'number' || !Number.isSafeInteger(requestedAcres) || requestedAcres <= 0` → `VALIDATION_ERROR` (`hire-contractor.ts:349-362`); over-field request → `CAPACITY_EXCEEDED` (363-369); the settled charge uses `field.acres` (370-372) | source-verified |
| 4.4 | Crew-days are `max(1, ceil(acres/10))` | Booking branch `hire-contractor.ts:501`; immediate branch 715 | source-verified |
| 4.5 | A higher offer cannot create capacity or raise the locked cost | `offeredRateCents` is accepted but never read by `bookContractor` (`src/farmbench/engine/contractor-capacity.ts:363-436`); the tool refuses an offer below the quote and charges `quotedRatePerAcre` (`hire-contractor.ts:584-612`) | source-verified |
| 4.6 | Booking persists service, field, week, acres, crew-days, rate and locked cost | `bookingItem` with `amountCents`, `productId`, `quantity`, `supplierId`, `acres`, `weekIndex`, `ratePerAcreCents` and full `contractorSpec` (`hire-contractor.ts:641-673`); `ScheduledItemState` (`src/farmbench/engine/state/record-state.ts:64-119`) | source-verified |
| 4.7 | 0% remaining is a specific code, not a throw | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` (`contractor-capacity.ts:418-435`); the hire tool returns the same code plus an actionable notice (`hire-contractor.ts:558-579, 726-747`). The bare `RangeError('CONTRACTOR_UNAVAILABLE')` lives only in `contractorRate` (`commercial-helpers.ts:16-29`) and is guarded by every live caller (CP-18) | source-verified |
| 4.8 | `plant_field` consumes the persisted booking | Reads the booking from `state.scheduled` by id (`registry-work-order-planting.ts:272-275`), matches field/service/window/terms (276-335), stamps `effectData.bookingId` (1425-1427); Night matches the completed order to the booking id (`coop-system.ts:957-973`) | source-verified |
| 4.9 | Own prior bookings reduce the pool once | `bookedCrewDaysForWeek` distributes each booking's crew-days over the weeks its `startDay..endDay` spans (`hire-contractor.ts:113-140`), fed both as the week drawdown and as `contractorContext` (546-557) | source-verified |
| 4.10 | The published `nextAvailableWeek` can be unbookable | `nextWeekWithCapacityFor` and `nextAvailableWeekForService` use the reputation-adjusted percentage without capping at physically free crew-days (`contractor-capacity.ts:254-280`; `hire-contractor.ts:172-197`), while the booking gate caps through `contractorAvailableCrewDays` (`contractor-capacity.ts:464-477`). Example (source arithmetic): score 100, pool 30, 25 crew-days booked → adjusted 20% → 6 crew-days advertised; physical free is 5, so a 6-crew-day (60-acre) request is refused | source-verified (finding CP-06) |
| 4.11 | The scan is 8 weeks, not 9 | See stage 3 row 3.7; horizon refusal at `startWeek > currentWeek + 7` (`hire-contractor.ts:503-538`) | source-verified (finding CP-17) |
| 4.12 | The overlap guard ignores the booking year | `startDay <= otherEnd && endDay >= otherStart` with no `dueYearIndex` comparison (`hire-contractor.ts:438-469`), so a next-year booking can collide with a same-day-window booking this year | source-verified (finding CP-19) |
| 4.13 | Booking count is bounded | `FOUNDATION_BOUNDS.maxContractorTerms = 32` (`src/farmbench/engine/state/foundation-seams.ts:16`), enforced at `hire-contractor.ts:486-495` | source-verified |

## Full trace

- **Public tool / action / schema:** `hire_contractor` booking branch; `plant_field` with `bookingId`/`contractorBookingId` (aliases admitted by `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS`, `src/farmbench/tools/input-schema-fallbacks.ts:1391-1396`).
- **Registration / availability predicate:** `machineryToolEntries` order 72, `externalLaborAllowed`.
- **Handler:** `hireContractorToolEntry.invoke`; `plant_field` → `createPlantingWorkOrder` → `contractorBookingForPlanting`.
- **Engine mutation:** one `scheduled` append; no cash at hire.
- **Scheduler / Night caller:** `settleDueContractorBookings` consumes or forfeits the booking (`coop-system.ts:1138-1457`).
- **Persisted state / invariants:** `scheduled` item; `assertScheduledItems` (`invariants-extra.ts:753-775`); unique scheduled ids (`invariants.ts:1398-1401`).
- **Observation / alert:** booking row (`observe-views.ts:5431-5505`); plant deadline alert (`observe-alerts.ts:2943-2975`).
- **Ledger / NAV settlement:** liability at hire (`scoring.ts:1565-1575`), cash at Night (stage 9).
- **Exact source symbols:** `bookContractor`, `ContractorBooking`, `nextWeekWithCapacity`, `nextWeekWithCapacityFor`, `contractorAvailableCrewDays`, `bookedCrewDaysForWeek`, `contractorContext`, `nextAvailableWeekForService`, `contractorBookingForPlanting`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The core booking contract holds: real field, M/A/E phase, whole acres, crew-day formula, state-derived rate, persisted terms and a booking-bound enabling path that rejects forged or reused ids. Two defects keep it from full support: the published next-available week can be unbookable because the hint omits the physical-free cap (CP-06), and the scan/horizon is 8 weeks rather than the stated 9 (CP-17). The year-less overlap comparison is a Low edge (CP-19).
