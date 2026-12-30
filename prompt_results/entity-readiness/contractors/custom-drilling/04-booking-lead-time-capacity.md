# Stage 4 — Booking, lead time and capacity

## Verdict

**Partially functional** (source-verified). Field, phase, acre, crew-day,
offer and persistence gates are live; the horizon is 8 weeks (F-07) and a
multi-week window pre-check can disagree with `bookContractor` (F-08).

## Scope

Verify booking gates: 9-week scan, unknown field, phase M/A/E, whole acres,
`crewDays = max(1, ceil(acres/10))`, no capacity from higher offers, typed
`CONTRACTOR_UNAVAILABLE` at 0% remaining, persisted booking fields, and
`plant_field` consuming the persisted booking.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Public tool/schema | `hire_contractor` (`hire-contractor.ts` line 234); `exportToolSchemas` generated schema; `REQUIRED_TOOL_ARGS.hire_contractor = [['service','operation'],['fieldId','field_id']]` | `phase: 'M/A/E'`, `available: externalLaborAllowed`; accepts `startDay`, `endDay`, `bookOnly`, `acres`, `boundaryId`, `grade`, `cancellationPct`, `cropId`, `seedUnits`, `seedUnit`, `seedLotId`, `rateCentsPerAcre`/`rate` | source-verified |
| Phase gate | `runner/dispatcher.ts` `isToolAvailableInPhase` → `PHASE_NOT_ALLOWED` | Outside M/A/E the call never reaches the handler | source-verified |
| Field gate | `hire-contractor.ts` lines 310–345 | Unknown field → `UNKNOWN_FIELD`; energy site → `FIELD_IS_ENERGY_SITE`; enterprise use (plant/drill) → `PRECONDITION_FAILED` with `terminate_land_enterprise` | source-verified |
| Whole acres | `hire-contractor.ts` lines 369–401 | `acres` must be a positive safe integer; `acres > field.acres` → `CAPACITY_EXCEEDED`; the charge uses the whole field acreage, never the caller's smaller number | source-verified |
| Future window | `hire-contractor.ts` lines 411–545 | `bookOnly` without `startDay` → `VALIDATION_ERROR`; `startDay` 1..365; same-day refused; `endDay = min(365, startDay + 7)` default; overlap on absolute days → `WINDOW_OVERLAP`; `cancellationPct` must equal 0.25; ≤ 32 live contractor bookings (`maxContractorTerms`) | source-verified |
| Crew days | `hire-contractor.ts` line 541 | `crewDays = Math.max(1, Math.ceil(acres / 10))` | source-verified |
| Horizon | `hire-contractor.ts` line 547 | `absoluteWeek > currentAbsoluteWeek + 7` → `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek: currentWeek + 8` | source-verified |
| Order-of-magnitude scan | `bookContractor` lines 450–459 (`candidateQuotes` length 8); `nextAvailableWeekForService` (8 iterations) | 8 weeks, not 9 (F-07) | source-verified |
| Capacity gate | `hire-contractor.ts` lines 590–660; `contractor-capacity.ts#bookContractor` | Per-week availability check then `bookContractor`; failure → `CONTRACTOR_UNAVAILABLE` + notice + `nextAvailableWeek` | source-verified |
| Offer floor | `hire-contractor.ts` lines 666–697 | `rateCentsPerAcre < quotedRatePerAcre` → `VALIDATION_ERROR`; over-market offer ignored (`ignoredArgs`), never raises cost | source-verified |
| Booking persist | `hire-contractor.ts` lines 699–785 | `dueDay`, `dueYearIndex`, `amountCents = round(ratePerAcre * acres)`, `productId`, `quantity` crew-days, `supplierId` fieldId, `effectKind:'field_effect'`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec` (service, field, week, crewDays, acres, start/end, rate, optional terms) | source-verified |
| Booking uniqueness | `hire-contractor.ts` lines 700–740 | `CONTRACTOR-<service>-<year>-<field>-<startDay>-<seq>` high-water scans scheduled, notices and program funds | source-verified |
| Enable consume | `registry-work-order-planting.ts#contractorBookingForPlanting` (line 256) | Matches id, kind, `productId` in `drill`/`plant`, field, window, terms; sets `effectData.bookingId`; repeats are `BOOKING_ALREADY_USED` | source-verified |
| Absent RangeError | `commercial-helpers.ts#contractorRate` line 20; all public callers guard `remainingCapacityPct > 0` | 0% remaining is a typed `CONTRACTOR_UNAVAILABLE` return, not a thrown `RangeError` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Non-existent field rejected | source-verified | `UNKNOWN_FIELD` |
| Phases outside M/A/E rejected | source-verified | dispatcher `PHASE_NOT_ALLOWED` |
| Integer acres + `max(1, ceil(acres/10))` crew-days | source-verified | handler lines 369–401, 541 |
| Offer cannot create capacity | source-verified | `bookContractor` |
| 0% remaining is a specific non-destructive code | source-verified | handler + `bookContractor` |
| Booking persists week/field/acres/service/locked cost | source-verified | booking item |
| `plant_field` consumes the persisted booking, not caller values | source-verified | `contractorBookingForPlanting` |
| Scan is 9 weeks ahead | **no** — 8 weeks | F-07 |
| Multi-week window check agrees with `bookContractor` | **no** | F-08 |

## Findings

- **F-07 (Low):** horizon is 8 weeks in code.
- **F-08 (Low):** the per-week window loop and `bookContractor`'s full
  `crewDays` start-week check can disagree.
- **F-12 (Low):** written seed terms partially enforced at enablement.

## Notes

- A booking placed for a calendar week earlier than today is treated as next
  year (`bookingYearIndex = yearIndex + 1`) and compared on absolute weeks.

