# Stage 04 — Booking, lead time and capacity

**Verdict: Partially functional (source-verified).**
Every booking gate named in the prompt is implemented and non-destructive, but a
booked hire releases its crew-days back into the weekly pool once it settles
(F-04), and the horizon is 8 weeks rather than 9 (F-07).

## Evidence matrix

| Requirement | Public tool / action & schema | Handler / engine | Persisted state & invariant | Observation / alert | Source symbol | Class |
|---|---|---|---|---|---|---|
| `bookContractor` scans for capacity / returns specific refusal | internal + `hire_contractor` | `bookContractor` → `nextWeekWithCapacityFor` over 8 candidate weeks; `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` | no mutation on failure | refusal notice + data | `src/farmbench/engine/contractor-capacity.ts#bookContractor` | source-verified |
| Rejects nonexistent field | `hire_contractor {fieldId}` | `field === undefined` → `UNKNOWN_FIELD {fieldId}` | no mutation | code | `hire-contractor.ts:316` | source-verified |
| Rejects energy site | `hire_contractor` | `field.energyUse !== undefined` → `FIELD_IS_ENERGY_SITE` | no mutation | code | `hire-contractor.ts` | source-verified |
| Phases outside M/A/E refused | tool declaration `phase: 'M/A/E'` | `availableToolsForState` + dispatcher `PHASE_NOT_ALLOWED` | no mutation | code | `src/farmbench/runner/dispatcher.ts`, `registry.ts` | source-verified |
| Enforces integer acres | `acres` input | `Number.isSafeInteger(requestedAcres) && requestedAcres > 0`; `requestedAcres > field.acres` → `CAPACITY_EXCEEDED`; then `acres = field.acres` (whole-field authority) | no mutation on failure | code | `hire-contractor.ts:380` | source-verified |
| `crewDays = max(1, ceil(acres/10))` | derived | computed for both booking and immediate paths | stored in `scheduled.quantity` / marker / booking response | `crewDays` | `hire-contractor.ts:541`, `:831` | source-verified |
| Higher offer cannot create crew-days | `rateCentsPerAcre` | offered rate only validated and disclosed; capacity from `contractorAvailableCrewDays` | no capacity change | `ignoredArgs` | `#bookContractor` | source-verified |
| 0% remaining `CONTRACTOR_UNAVAILABLE` | `hire_contractor` | refused when `remainingCapacityPct <= 0` or `crewDays > availableCrewDays` | no mutation | notice + nextAvailableWeek | `#bookContractor` | source-verified |
| Booking persists week/field/acres/service/cost | `bookOnly`/`startDay` | builds `scheduled` item of kind `contractor_booking` with `dueDay`, `dueYearIndex`, `supplierId`, `acres`, `weekIndex`, `ratePerAcreCents`, `amountCents`, `quantity`, `contractorSpec` | `assertScheduledItems` validates id composite, positive `amountCents`/`quantity`, known service, existing field | `contractor.bookings[]`; `tillBookingAlerts` | `hire-contractor.ts:746-808`, `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` | source-verified |
| Booking window horizon | `startDay`/`endDay` | `startDay` 1..365, same-day rejected, `endDay` ≥ startDay and ≤365; `absoluteWeek > currentAbsoluteWeek + 7` → `CONTRACTOR_UNAVAILABLE` | — | `horizonEndWeek` | `hire-contractor.ts:543` | source-verified |
| Multi-week window capacity | `startDay`/`endDay` | per-week `availableCrewDays` check before calling `bookContractor` | — | `neededCrewDays` / `availableCrewDays` | `hire-contractor.ts:594` | source-verified |
| Cancellation term locked to 25% | `cancellationPct` | rejects any caller value ≠ `CONTRACTOR_CANCELLATION_PCT` | — | `documentedCancellationPct` | `hire-contractor.ts:511` | source-verified |
| Overlap refused | `startDay`/`endDay` | absolute-day overlap against same service/field | — | `WINDOW_OVERLAP` | `hire-contractor.ts:473` | source-verified |
| Booking cap | — | `FOUNDATION_BOUNDS.maxContractorTerms` → `BOOKING_LIMIT_EXCEEDED` | — | code | `hire-contractor.ts:530` | source-verified |
| Offered rate below quote refused | `rateCentsPerAcre` | `VALIDATION_ERROR` before any mutation | — | `quotedRatePerAcre` | `hire-contractor.ts:669` | source-verified |

## Trace

1. The dispatcher validates phase (`M/A/E`), argument names and required
   alternatives (`service`/`operation` and `fieldId`/`field_id`) before the
   handler runs. `hire_contractor` also validates that `service` is one of the
   nine published ids before any state change.
2. The field lookup and field-type checks precede the booking branch:
   nonexistent field (`UNKNOWN_FIELD`), energy site (`FIELD_IS_ENERGY_SITE`),
   enterprise precondition for plant/drill, no-till/strip-till refusal for till,
   trafficability for till, and already-tiled/frozen for tiling.
3. `bookOnly` with no `startDay` is rejected (`VALIDATION_ERROR`); immediate
   plant/drill is rejected with `ENABLING_TOOL_REQUIRED`.
4. For a future window the handler rejects same-day booking, out-of-range days,
   overlaps, a wrong cancellation percentage, the booking-count cap, and windows
   beyond the 8-week advertised horizon, then checks every week the window spans.
5. `bookContractor` is called with the state-derived context
   (`bookedCrewDaysForWeek`, `contractorScore`, `npcBookedSharePct`). On success
   it returns the seeded quote rate and a locked booking; the handler compares any
   offered rate against that quote, computes `lockedCostCents =
   round(ratePerAcre * acres)`, allocates a high-water booking id (scanning
   `scheduled`, notices and funds keys) and appends the `contractor_booking` item.
6. `bookedCrewDaysForWeek` counts scheduled items (spread across their window) plus
   the immediate-hire and custom-job markers. The unit tests CT-05 and CT-09
   exercise the capacity-fit hint and the physical-pool cap.

## Findings

- **F-04 (Medium):** `settleDueContractorBookings` removes the scheduled item on
  settlement without writing a `hire_contractor_crew` marker (unlike the immediate
  path), so the crew-days return to the weekly pool mid-week and a second booking
  can exceed the physical pool. `bookedCrewDaysForWeek` does read such markers for
  immediate hires and custom jobs; the booked-settlement path simply never writes one.
- **F-07 (Low):** the prompt describes a 9-week-ahead scan through
  `nextWeekWithCapacity`; the current contract is an 8-week horizon and the helper
  used is `nextWeekWithCapacityFor`.
