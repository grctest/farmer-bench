# 04 — Booking, lead time and capacity

**Stage verdict: Partially functional.** Field validation, integer acres, crew-day derivation, capacity gate, refused-booking non-destructiveness and persisted booking terms are implemented. The nine-week scan is missing (F-02), settled crew-days are not retained (F-03), and a below-quote offer on a tiling booking is ignored instead of refused (F-07).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Rejects nonexistent `fieldId` | `UNKNOWN_FIELD` before any capacity/cash work | source-verified |
| Rejects phases outside M/A/E | `tool.phase = 'M/A/E'`; dispatcher's `isToolAvailableInPhase` returns `PHASE_NOT_ALLOWED` before the handler | source-verified |
| Enforces integer acres | `acres` must be a safe integer > 0; fractional rejected `VALIDATION_ERROR` | source-verified |
| Rejects acres above field | `CAPACITY_EXCEEDED`; then `acres := field.acres` (whole-field pricing) | source-verified |
| `crewDays = max(1, ceil(acres/10))` | Both immediate and booking branches | source-verified |
| Start/end day window validation | `startDay` 1..365, same-day rejected, `endDay` in `startDay..365`, overlap check on absolute days | source-verified |
| Horizon | Current + 7 bookable weeks (8-week horizon); later weeks → `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek` and `nextAvailableWeek` hint | source-verified |
| 9-week scan | Not present (see F-02); `nextWeekWithCapacityFor` over 8-week arrays | source-verified |
| Higher offer cannot create crew-days | `bookContractor` treats `offeredRateCents` only as disclosure (`offeredRateIgnoredCents`); capacity comes only from the seeded pool and persisted farm bookings | source-verified |
| 0% remaining refuses specifically and non-destructively | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` (never creates crew-days); handler adds a refusal notice and leaves economics untouched | source-verified |
| Booked week/field/acres/service/locked cost persist | `scheduled` item `contractor_booking` with `dueDay`, `dueYearIndex`, `amountCents`, `productId: 'tiling'`, `quantity: crewDays`, `supplierId: fieldId`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec` | source-verified |
| Booked week can settle to real tile install | Night `settleDueContractorBookings` (stage 02/09) | source-verified |
| Caller cannot underprice (tiling immediate) | Immediate path rejects `rateCentsPerAcre < ratePerAcre` with `VALIDATION_ERROR` | source-verified |
| Caller cannot underprice (tiling booking) | **No** — in the booking branch `offeredRate` is forced `undefined` for `service === 'tiling'`, so a below-quote `rateCentsPerAcre` is accepted at the state-derived quote and not echoed as `ignoredArgs` | source-verified |
| Over-market offer is discarded | Non-tiling/immediate echo `ignoredArgs`; tiling immediate echoes if different | source-verified |

## End-to-end trace

1. **Dispatch:** `hire_contractor` (order 72, domain `machinery`, action `hire_contractor`, phase `M/A/E`, `available = externalLaborAllowed`). Args validated by `validateToolArgs` against the generated closed schema (413 properties); required alternatives `service|operation` and `fieldId|field_id`.
2. **Handler validation order:** service presence (`VALIDATION_ERROR`) → known service (`UNKNOWN_SERVICE`) → `bookOnly` needs `startDay` → immediate plant/drill refusal → `UNKNOWN_FIELD` → `FIELD_IS_ENERGY_SITE` → tillage/plant gates → tiling gates (`already tiled`, `soil.temperatureC <= 0`) → acres integer and ≤ field.acres → whole-field acres.
3. **Booking branch:** `boundaryId`/`grade` length, `startDay` 1..365 and not today, `endDay`, absolute-day overlap (`WINDOW_OVERLAP`), `cancellationPct` must equal `CONTRACTOR_CANCELLATION_PCT`, booking-count cap (`BOOKING_LIMIT_EXCEEDED`), horizon check, per-week capacity loop (`contractorAvailableCrewDays`), `bookContractor`, quoted rate, offered-rate validation (non-tiling), locked cost, booking id high-water scan, `ContractorBooking` persisted.
4. **Immediate branch:** get current week, harvest window gate (not tiling), crewDays, `bookContractor`, rate (`tilingRatePerAcre` for tiling), offered-rate validation, cash check (`INSUFFICIENT_FUNDS` with `borrow_operating_line`), field effect, ledger, reputation, work order, crew marker.
5. **Scheduler/Night caller:** settlement at Night via `settleDueContractorBookings`; no scheduler dispatch for the contractor order.
6. **Persisted state / invariants:** `scheduled[]`, `contractorSpec`, `amountCents`, `quantity`; `assertScheduledItems` and `assertStateInvariants` validate booking ids, service ids and field existence.
7. **Observation/alert:** booking row in `observation.contractor.bookings` (week, field, crew days, but no tiling alert — F-06). `hire_contractor` refuses with `CONTRACTOR_UNAVAILABLE` and adds `NOTICE-CONTRACTOR-REFUSAL-...` with `get_contractor_market` as the notice hint mapping (`NOTICE_TOOL_BY_CODE`).
8. **Ledger/NAV:** a booked tiling hire shows no ledger change until Night settlement; the lock is `amountCents = Math.round(ratePerAcre × acres)`.
9. **Exact symbols:** `hireContractorToolEntry.invoke`, `bookContractor`, `nextWeekWithCapacityFor`, `nextAvailableWeekForService`, `contractorAvailableCrewDays`, `contractorAdjustedRemainingPct`, `bookedCrewDaysForWeek`, `contractorContext`, `tilingRatePerAcre`, `CONTRACTOR_CANCELLATION_PCT`, `FOUNDATION_BOUNDS.maxContractorTerms`.

## Gaps in this stage

- **F-02 (Medium):** period is eight weeks, not nine.
- **F-03 (Medium):** after a booked hire settles, `settleDueContractorBookings` removes the `contractor_booking` row without writing the `hire_contractor_crew` marker that the immediate path writes. `bookedCrewDaysForWeek` then returns 0 for that week, so a second booking in the same week can draw fresh crew-days from an already-consumed pool.
- **F-07 (Low):** tiling booking ignores a caller rate below the quote; immediate tiling rejects it. Fix: apply the same offered-rate check and `ignoredArgs` echo in the booking branch.
