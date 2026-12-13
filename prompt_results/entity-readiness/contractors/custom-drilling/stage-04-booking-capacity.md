# Stage 4 - Booking, lead time and capacity

Verdict: **Partially functional** (whole-field acres silently override a smaller request; the scan is 8 weeks; capacity is not reserved to the farm's enabling order).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Phase gate M/A/E | `hire_contractor` is `phase: 'M/A/E'`; `plant_field` is `phase: '*'` | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:190-200`; `src/farmbench/tools/registry/field-work.ts:290-300` |
| Nonexistent field rejected | `UNKNOWN_FIELD` before any booking | source-verified: `hire-contractor.ts:277-280` |
| Energy site / enterprise field rejected | `FIELD_IS_ENERGY_SITE`; `PRECONDITION_FAILED` with `terminate_land_enterprise` for `drill`/`plant` | source-verified: `hire-contractor.ts:281-299` |
| Integer acres | non-number, non-safe-integer or <= 0 rejected (`VALIDATION_ERROR`); acres above field rejected (`CAPACITY_EXCEEDED`) | source-verified: `hire-contractor.ts:347-364` |
| Whole-field charge | `requestedAcres` is validated, then `const acres = field.acres` is used for crew-days and locked cost, with no `ignoredArgs` echo for the overridden request | source-verified: `hire-contractor.ts:347-364,600-605` (finding DRL-06) |
| Crew-days formula | `crewDays = Math.max(1, Math.ceil(acres / 10))` | source-verified: `hire-contractor.ts:493` |
| Written window | `startDay` 1..365, same-day rejected, `endDay` defaults to `min(365, startDay + 7)` and must be `startDay..365` | source-verified: `hire-contractor.ts:371-429` |
| No overlap | an overlapping booking for the same service and field returns `WINDOW_OVERLAP` with the conflicting id | source-verified: `hire-contractor.ts:430-456` |
| Published cancellation term only | a caller `cancellationPct` other than 0.25 is refused | source-verified: `hire-contractor.ts:457-474` |
| Booking count bound | at most `FOUNDATION_BOUNDS.maxContractorTerms` (32) contractor bookings | source-verified: `hire-contractor.ts:476-490`; `src/farmbench/engine/state/foundation-seams.ts:16` |
| 0% capacity rejection | `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`; the state keeps a refusal notice but no cash/crew is consumed | source-verified: `hire-contractor.ts:550-566`; `src/farmbench/engine/contractor-capacity.ts:354-452` |
| Successful booking persists terms | `scheduled` item `{kind: 'contractor_booking', productId: 'drill', quantity: crewDays, supplierId: fieldId, amountCents: lockedCost, dueDay: startDay, dueYearIndex, contractorSpec {service, fieldId, weekIndex, crewDays, acres, startDay, endDay, ratePerAcreCents, cropId?, seedUnits?, seedUnit?, seedLotId?}}` | source-verified: `hire-contractor.ts:633-681` |
| Enabling order consumes the persisted booking | `contractorBookingForPlanting` reads the persisted item and spec, not caller labels | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:196-283` |
| Scan horizon | eight weeks (`currentWeek..currentWeek+7`) rather than the prompt's nine; `nextWeekWithCapacity` is used by the market view and `nextWeekWithCapacityFor` by booking/hire | source-verified: `hire-contractor.ts:495-520`; `contractor-capacity.ts:216-260`; DRL-08 |
| Capacity reserved for the farm's order | none: the booking is not consulted by `bindRunnableCropWorkOrder`, so the crew-day reservation does not make the plant order runnable | source-verified: `src/farmbench/tools/registry-work-order-zones.ts:269-302` (DRL-01) |

## Notes

- The booking is a capacity/price reservation against the seeded regional pool; it does not reserve a machine, an operator or a crew for the farm's own order.
- The `drill` service shares the `plant` crop operation, and the booking spec accepts crop/seed terms so the enabling order can be checked against what was booked.
