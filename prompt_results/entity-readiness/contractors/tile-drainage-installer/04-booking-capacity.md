# Stage 4 — Booking, lead time and capacity

**Question:** does `bookContractor` enforce a real scarce pool on a real field, reject bad requests specifically, and persist the booked week/field/acres/service/locked cost for the completion?

**Verdict: Partial. The booking gate and persistence are correct; the pool is not drawn down by immediate hires (TDI-M1) and the published next-week/available hints are not capped at physical free crew-days (TDI-M2).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Rejects nonexistent `fieldId` | `hire-contractor.ts` line 285–288 `UNKNOWN_FIELD` | source-verified | Pass |
| Phase restricted to M/A/E | `hire-contractor.ts` `phase: 'M/A/E'`; `registry-types.ts#isToolAvailableInPhase`; dispatcher `PHASE_NOT_ALLOWED` | source-verified | Pass |
| Integer acres | `hire-contractor.ts` lines 349–362 (`Number.isSafeInteger`, > 0) applied to `requestedAcres`, which defaults to `field.acres` | source-verified | Pass (a smaller requested acreage is then silently expanded to the whole field: `acres = field.acres`) |
| `crewDays = max(1, ceil(acres/10))` | `hire-contractor.ts` line 501 and 715 | source-verified | Pass |
| Capacity checked against the physical pool | `contractor-capacity.ts#bookContractor` → `#contractorAvailableCrewDays` (min of reputation-adjusted and physical free) | source-verified | Pass |
| A higher offer cannot create crew-days | `bookContractor` never reads `offeredRateCents`; handler charges `ratePerAcre` from the quote | source-verified | Pass |
| 0 % remaining is a specific non-destructive refusal | `#ContractorBookingResult` `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}`; handler adds a notice only | source-verified | Pass |
| Booked week/field/acres/service/locked cost persist | `contractor_booking` item with `contractorSpec` and `amountCents`; invariant `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` | source-verified | Pass |
| The week's crew pool is drawn down by every hire | only scheduled `contractor_booking` items count in `hire-contractor.ts#bookedCrewDaysForWeek`; the immediate branch adds no scheduled item | source-verified | **Fail — TDI-M1** |
| Published available crew-days never exceed physical free days | `machinery.ts#contractorMarketView` computes `floor(adjusted/100 * pool)` without the `contractorAvailableCrewDays` cap; `hire-contractor.ts#nextAvailableWeekForService` and `observe-views.ts` next-week hints likewise use reputation-adjusted remaining only | source-verified | **Fail at trusted standing — TDI-M2** |
| The scan is 9 weeks ahead | `bookContractor` candidate quotes `Array.from({length: 8})`; horizon guard `startWeek > currentWeek + 7`; `get_contractor_market` `weekCount = 8`; the acceptance test expects 9 for `get_contractor_market` | source-verified + committed-artifact | **Fail/drift — TDI-L1** |

## Full trace

1. **Argument resolution.** `invoke` reads `service|operation`, `fieldId|field_id` through `stringArg`, rejects an unknown service with `UNKNOWN_SERVICE` and an unknown field with `UNKNOWN_FIELD`, and validates `startDay` 1..365, `endDay` in `startDay..365`, `bookOnly` needs `startDay`, same-day hire rejected, fractional/oversize acres rejected.
2. **Horizon.** `startWeek = floor((startDay−1)/7)`; a start beyond `currentWeek + 7` is refused with `CONTRACTOR_UNAVAILABLE` and a `nextAvailableWeek` computed from the 8-week horizon quotes. A past day-of-year is treated as next year (`bookingYearIndex = yearIndex + 1`) but the horizon test compares week-of-year only, so a next-year booking can be far beyond 8 calendar weeks while passing the guard (Low, recorded with TDI-L1).
3. **Pool check.** `bookContractor` builds the quote, applies `applyContractorBookings` for the farm's own bookings, applies `reputationAdjustedContractorCapacityPct`, then asks `contractorAvailableCrewDays` for the bookable headcount (capped at physical free). It accepts if `remaining > 0 && crewDays <= availableCrewDays`.
4. **Persistence.** The handler appends a `contractor_booking` scheduled item: `id CONTRACTOR-<service>-<startDay>-<seq>`, `dueDay startDay`, `dueYearIndex`, `amountCents lockedCost`, `productId service`, `quantity crewDays`, `unit 'crew-days'`, `supplierId fieldId`, `effectKind 'field_effect'`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec`.
5. **Drawdown.** `bookedCrewDaysForWeek` reads `state.scheduled` only. The immediate branch (no `startDay`) installs the tile and returns without adding any item, so the next immediate or booked call in the same week sees the original pool. The completion work order it appends carries no crew-day field.
6. **Hints.** `contractorMarketView`'s `availableCrewDays` and `nextAvailableWeek`, `bookContractor`'s `nextAvailableWeek`, `#nextAvailableWeekForService` and the observation next-week strip each derive capacity slightly differently; none of the first four uses the physical cap that the booking gate uses. Worked example: pool 12, 6 crew-days already booked (raw remaining 50 %), standing 100 → factor 1.2 → adjusted 60 % → shelf says `floor(0.6×12) = 7` crew-days, but `bookContractor` caps at 6 and refuses a 7-crew-day request.

## Stage findings

- **TDI-M1 (Medium):** immediate hires do not persist crew-day drawdown.
- **TDI-M2 (Medium):** capacity/next-week hints can exceed the physical pool at trusted standing and ignore the farm's own bookings in the observation strip.
- **TDI-L1 (Low):** 8-week horizon versus the 9-week surface the acceptance test pins; next-year booking bypasses the horizon.

## Not re-probed

Pool drawdown and hint values are source-derived; no seeded quote was executed.
