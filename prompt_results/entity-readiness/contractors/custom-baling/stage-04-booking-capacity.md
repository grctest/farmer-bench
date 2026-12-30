# Stage 04 — Booking, lead time and capacity

**Stage verdict:** Partial (source-verified). Core booking validation, integer
acres, `crewDays = max(1, ceil(acres/10))`, 8-week horizon, offer floor and
persisted booking are live; NPC share enforcement (CB-AUD-02) and post-settlement
drawdown persistence (CB-AUD-04) are incomplete.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `hire_contractor` (`domain:'machinery'`, `phase:'M/A/E'`, `available: externalLaborAllowed`); schema admits `service`, `fieldId`, `acres`, `startDay`, `endDay`, `bookOnly`, `rateCentsPerAcre`, `cancellationPct`, `boundaryId`, `grade`, `cropId`, `seedUnits`. | source-verified |
| Reachable | `bookOnly` requires a future `startDay` (`bookOnly && startDayRaw === undefined` → `VALIDATION_ERROR`); `startDay` must be 1..365, not equal to today; a real `fieldId` is mandatory; phase gate is M/A/E. | source-verified |
| Executed | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` validates and calls `src/farmbench/engine/contractor-capacity.ts#bookContractor`. | source-verified |
| Effective | Booked path creates `scheduled` item `{id, dueDay, dueYearIndex, kind:'contractor_booking', amountCents, productId:service, quantity:crewDays, unit:'crew-days', supplierId:fieldId, effectKind:'recorded_only', acres, weekIndex, ratePerAcreCents, contractorSpec}`. Immediate path posts ledger/work order/marker. | source-verified |
| Observable | `hire_contractor` response reports `booked`, `bookingId`, `crewDays`, `recordedOnly`, `lockedCostCents`, `ratePerAcre`, `quotedRatePerAcre`, `cancellationPenaltyCents`, `nextAvailableWeek` on refusal. | source-verified |
| Recoverable | `CONTRACTOR_UNAVAILABLE` returns a specific code and a non-destructive refusal plus `nextAvailableWeek`; missing field returns `UNKNOWN_FIELD`; wrong phase returns `PHASE_NOT_ALLOWED`; below-quote offer returns `VALIDATION_ERROR` with `quotedRatePerAcre`; disallowed external labour returns `EXTERNAL_LABOR_DISABLED` (dispatcher) and hides the tool. | source-verified |
| Settled | `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` validates booking id identity, positive integer amount/quantity, known service and existing field; `settleDueContractorBookings` settles at Night. | source-verified |

## Validation trace (line-level)

- `service` resolution: `stringArg(input,'service') || stringArg(input,'operation')`;
  empty → `VALIDATION_ERROR`; unknown → `UNKNOWN_SERVICE` with `validServices`.
- `fieldId`: `UNKNOWN_FIELD` if absent; energy site → `FIELD_IS_ENERGY_SITE`.
- `acres`: default `field.acres`; requires `Number.isSafeInteger` and `> 0`;
  `> field.acres` → `CAPACITY_EXCEEDED`; the handler then uses `const acres =
  field.acres` (whole-field settlement; a caller cannot underprice a partial
  acreage).
- Ordered booking (`bookOnly || startDayRaw !== undefined`):
  - `startDay` integer 1..365, not today (`startDay === state.clock.day`
    rejected); `endDay` default `min(365, startDay + 7)`, must be
    `startDay..365`.
  - `bookingYearIndex` rolls to next year when `startDay < clock.day`;
    `WINDOW_OVERLAP` uses absolute days; `cancellationPct` must equal
    `CONTRACTOR_CANCELLATION_PCT` (0.25); max scheduled bookings bounded by
    `FOUNDATION_BOUNDS.maxContractorTerms`; `crewDays = max(1, ceil(acres/10))`.
  - Horizon: `absoluteWeek > currentAbsoluteWeek + 7` →
    `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek` and `nextAvailableWeek`.
  - Every week in a multi-week window must absorb its spread share
    (`perWeekCrewDays + remainder`); failure returns the first short week.
  - `bookContractor` is called with `offeredRateCents` when given,
    `bookedCrewDaysForWeek`, `contractorScore` and `npcBookedSharePct`;
    `bookContractor`'s own `contextForWeek` currently drops the NPC share
    (CB-AUD-02).
  - Offer guard: missing/non-integer/`< quotedRatePerAcre` → `VALIDATION_ERROR`;
    an above-quote offer is accepted as `ignoredArgs` and never changes the
    charged rate (`ratePerAcre = quotedRatePerAcre`).
  - Persisted cost: `lockedCostCents = Math.round(ratePerAcre * acres)`; id
    uses field/year/startDay high-water scan over `scheduled`, `notices` and
    `programsState.funds`.
- Immediate booking:
  - `crewDays = max(1, ceil(acres/10))`; `bookContractor` called for the
    current week; `ratePerAcre` from `booking.booking.rateCents`; same offer
    guard; cash check `< costCents` → `INSUFFICIENT_FUNDS` with
    `borrow_operating_line`; ledger debit/credit; completed contractor work
    order; `hire_contractor_crew:<year>:<week>:<service>` marker.

## Capacity accounting and defects

- `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek`
  sums live `contractor_booking` items by `(year, service)` and immediate
  markers. It is used by `contractorContext` and the market view.
- Immediate bookings persist a marker; **settled** bookings are removed from
  `scheduled` in `coop-system.ts#settleDueContractorBookings` without writing a
  marker (CB-AUD-04). Same-week rebooking can therefore reuse consumed
  crew-days.
- `bookContractor` itself does not consume `npcBookedSharePct` (CB-AUD-02),
  even though its callers spread `contractorContext` into it.
- `bookContractor` failure scans
  `candidateQuotes = Array.from({length: 8})` from `weekIndex` with
  `nextWeekWithCapacityFor(..., crewDays,...)` so `nextAvailableWeek` is
  physically absorbable (not merely >0%). `remainingCapacityPct === 0`
  returns `CONTRACTOR_UNAVAILABLE`; `contractorRate` is never called at 0.
- A `RangeError` in `bookContractor` for bad `crewDays`/offer is pre-empted by
  handler validation; direct engine callers can still receive the documented
  RangeError. The handler's own refusal path is non-throwing and recoverable.

## Findings escalated

- CB-AUD-02 (Medium): immediate hire ignores NPC arena share.
- CB-AUD-04 (Medium): honoured booking releases crew-day drawdown at settlement.
- CB-AUD-01 (Medium): published quote and charged rate differ under adjusted
  capacity/standing.
