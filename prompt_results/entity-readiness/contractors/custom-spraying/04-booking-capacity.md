# Stage 4 — Booking, lead time and capacity

Status: **functional for validation, capacity and persistence**; **partial** for the horizon (8 weeks, not 9), `spray_field` binding validation at creation (F4), observation's next-slot figure (F11) and fulfilment of the booked window (F0).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Nonexistent field | `hire_contractor` returns `UNKNOWN_FIELD` for an unknown `fieldId` and `FIELD_IS_ENERGY_SITE` for an energy field | source-verified |
| Phase restriction | Tool entry `phase: 'M/A/E'`; dispatcher refuses phase `night`/`reflection` | source-verified |
| Integer acres | `acres` must be a positive safe integer and `<= field.acres`; else `VALIDATION_ERROR`/`CAPACITY_EXCEEDED`. The authoritative `field.acres` is then settled (a smaller caller acreage cannot under-price) | source-verified |
| Crew-day formula | `crewDays = max(1, ceil(acres / 10))` (whole-field authoritative acres) | source-verified |
| Higher offer cannot create capacity | `offeredRateCents` is used only for proposal validation/disclosure; `bookContractor` ignores it for availability and pricing | source-verified |
| Offer floor | `rateCentsPerAcre` must be a whole cent ≥ `quotedRatePerAcre`; below-floor returns `VALIDATION_ERROR`; above-quote is echoed in `ignoredArgs` and the quote is charged | source-verified |
| Capacity scan | `nextWeekWithCapacityFor` scans candidate quotes for the requested crew-days; `bookContractor` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` | source-verified |
| Horizon | 8 bookable weeks: `absoluteWeek > currentAbsoluteWeek + 7` refuses with `CONTRACTOR_UNAVAILABLE` and a hint. Not 9 weeks (F7) | source-verified |
| 0% capacity | `bookContractor` returns `CONTRACTOR_UNAVAILABLE`; `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` if called at 0% (public quote helpers guard it to 0) | source-verified |
| Multi-week windows | Each occupied week's share of `crewDays` is capacity-checked; any short week returns `CONTRACTOR_UNAVAILABLE` | source-verified |
| Overlap guard | same field + same service + overlapping date range returns `WINDOW_OVERLAP` | source-verified |
| Booking window | `startDay` is 1..365, `startDay === clock.day` rejected ("same-day hire is rejected"), `endDay` ≥ `startDay`, ≤ 365 | source-verified |
| Persisted booking | `scheduled` row: `id = CONTRACTOR-spraying-<year>-<field>-<startDay>-<seq>`, `dueDay`, `dueYearIndex`, `amountCents`, `productId='spraying'`, `quantity=crewDays`, `unit='crew-days'`, `supplierId=fieldId`, `effectKind='field_effect'`, `weekIndex`, `ratePerAcreCents`, `contractorSpec` (service, fieldId, weekIndex, crewDays, acres, startDay, endDay, ratePerAcreCents, boundary/grade/crop/seed terms) | source-verified |
| Enabling binding | `spray_field` writes caller `bookingId` into `effectData.bookingId`; Night requires `boundSprayApplication` (same field + booking id, completed order) to settle; otherwise the booking forfeits 25% and −3 standing | source-verified |
| Forged binding | `spray_field` does not validate that `bookingId` exists, matches the field, is a spraying booking, or is unused (F4) | source-verified |
| Awaiting enablement | `settleDueContractorBookings` has a deferral path for plant/drill but none for spraying: it forfeits immediately on the due Night if the bound order is absent/incomplete (F10) | source-verified |
| Cancellation term guard | A caller `cancellationPct` other than 0.25 is refused (`VALIDATION_ERROR`); blank or 0.25 accepted | source-verified |
| Booking cap | `FOUNDATION_BOUNDS.maxContractorTerms` = 32; excess returns `BOOKING_LIMIT_EXCEEDED` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `hire_contractor` (`service`, `fieldId`, `startDay`, `endDay`, `bookOnly`, `acres`, `rateCentsPerAcre`, `boundaryId`, `grade`, `cancellationPct`, optional crop/seed terms); `cancel_contractor_booking` (`bookingId`); `spray_field` (`fieldId`, `productId`, `rateLPerAcre`, `bookingId`, ...). |
| Registration / availability predicate | `hire_contractor` requires external labour; `cancel_contractor_booking` and `spray_field` are M/A/E and state-independent. |
| Handler | `hireContractorToolEntry` booking branch; `cancel_contractor_booking` in `machinery.ts`; `spray_field` in `field-work.ts`. |
| Engine mutation | `state.scheduled` push; `bookContractor` pure decision; `bookedCrewDaysForWeek` derives own drawdown (bookings + markers); `spray_field` creates a work order and (with a bound pair) attempts activation. |
| Scheduler / Night caller | `settleDueContractorBookings` at Night via `runNightDomainPasses`; `dueStamp = (dueYearIndex ?? clock.yearIndex) * 365 + dueDay`; overdue > 7 days or 3 deferrals triggers forfeiture. |
| Persisted state & invariants | `assertScheduledItems` validates the composite year/field/id identity, positive integer amount/quantity, service id and field existence. The row is removed at settlement/forfeiture. |
| Observation / alert | Booking row in observation exposes id, dueDay/dueYearIndex, amountCents, service, fieldId, weekIndex, crewDays/crewDaysByWeek, ratePerAcre, quotedRatePerAcre, lockedCostCents, enablingApplied, cancellationPenaltyCents; `nextEnablingTool` is null for spraying (F3). |
| Ledger / NAV settlement | No cash at booking; the locked cost is a liability in `outstandingObligationsCents`. Settlement debits `contractor_expense` and credits `cash` once. |
| Exact source symbols | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`, `#bookedCrewDaysForWeek`, `#contractorContext`, `#nextAvailableWeekForService`; `engine/contractor-capacity.ts#bookContractor`, `#nextWeekWithCapacityFor`, `#contractorAvailableCrewDays`; `engine/coop-system.ts#settleDueContractorBookings`, `#boundSprayApplication`; `tools/registry/machinery.ts` (`cancel_contractor_booking`); `engine/state/invariants-extra.ts#assertScheduledItems`; `engine/state/foundation-seams.ts#FOUNDATION_BOUNDS`. |
| Evidence class | source-verified |

## Notes / residual risks

- A caller asking for `acres = 10` on a 100-acre field books and settles the whole 100 acres (anti-underpricing), and the payload reports the field acreage.
- With no validated `bookingId`, a typo produces a completed spray on the field but the real booking then forfeits at Night (F4).
- A `spray_field` order created or still queued on the due day does not defer settlement: without a completed bound order at Night the booking forfeits (F10). Combined with F0, every booked spraying window on a no-rig farm ends in forfeiture.
- The horizon is 8 weeks, not 9 (F7). A 9th-week request returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek` and a next-week hint inside the published window.
