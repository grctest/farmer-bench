# Stage 4 - Booking, lead time and capacity

**Gate (Executed):** `bookContractor` scans ahead through `nextWeekWithCapacity`, rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, and never lets an offered rate buy capacity that the seeded pool does not have. `CONTRACTOR_UNAVAILABLE` at 0% is non-destructive, a successful booking persists week/acreage/service/locked cost, and reputation does not fabricate crew-days.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Nonexistent field rejected | `UNKNOWN_FIELD` (`hire-contractor.ts:285-288`) | source-verified |
| Phase gate | Tool phase `M/A/E` (`hire-contractor.ts:204`); dispatcher phase gate | source-verified |
| Integer acres | `requestedAcres` must be a safe integer > 0 and <= field acres (`hire-contractor.ts:349-369`) | source-verified |
| Crew days | `const crewDays = Math.max(1, Math.ceil(acres / 10))` where `acres = field.acres` (`hire-contractor.ts:501`, `:715`); a smaller caller acreage is not echoed as ignored | source-verified |
| Offered rate cannot buy capacity | `bookContractor` never reads `offeredRateCents` (`contractor-capacity.ts:363-436`); the handler validates `offeredRate >= quotedRatePerAcre` and charges the quote (`hire-contractor.ts:539-612`, `:748-776`) | source-verified |
| 0% rejection | `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` (`contractor-capacity.ts:418-435`); `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` only when called directly at <=0 (`commercial-helpers.ts:16-29`) | source-verified |
| Non-destructive refusal | Failure returns the original `state` (plus one refusal notice in `withContractorRefusalNotice`, `hire-contractor.ts:80-105`, `:558-579`) | source-verified |
| Booking persists terms | `scheduled[]` item carries `dueDay`, `dueYearIndex`, `amountCents`, `productId`, `quantity`, `unit`, `supplierId`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec` (`hire-contractor.ts:641-673`) | source-verified |
| Reputation cannot fabricate crew-days | `contractorAvailableCrewDays` caps at `min(reputation-adjusted, physically free)` (`contractor-capacity.ts:464-477`) | source-verified |
| **Immediate hires do not draw down the pool** | `bookedCrewDaysForWeek` counts only `scheduled[]` items of kind `contractor_booking` (`hire-contractor.ts:113-140`); the immediate branch never appends one (`:1211-1276`) | source-verified |
| **Multi-week windows are only checked on the start week** | Booking checks one `bookContractor` call at `startWeek` (`hire-contractor.ts:546-557`) but the window may span weeks and `bookedCrewDaysForWeek` splits the crew-days across every week of `startDay..endDay` (`:131-138`) | source-verified |
| **Next-year bookings use the wrong year's pool** | `bookingYearIndex = startDay < clock.day ? yearIndex+1 : yearIndex` (`hire-contractor.ts:496-500`) but `bookedCrewDaysForWeek` filters `dueYearIndex === state.clock.yearIndex` (`:118-124`) | source-verified |
| Horizon | start week must be `<= currentWeek + 7` (`hire-contractor.ts:502-538`) | source-verified |
| `nextAvailableWeek` may be unbookable | `nextWeekWithCapacityFor` computes `floor(remainingPct/100*pool)` from the reputation-adjusted percentage, without the physical cap that `contractorAvailableCrewDays` applies (`contractor-capacity.ts:254-280`, `:464-477`) | source-verified |
| Booking id reuse | Ids are `CONTRACTOR-<service>-<startDay>-<n>` where `n` is the smallest unused among *current* scheduled items (`hire-contractor.ts:613-621`); a settled booking frees the id | source-verified |

## Trace

- **Tool/schema:** `hire_contractor` (`service`, `fieldId`, `acres`, `startDay`/`bookOnly`, `endDay`, `rateCentsPerAcre`, `cancellationPct`, spec fields).
- **Registration/availability predicate:** machinery entry, M/A/E, `externalLaborAllowed`.
- **Handler:** `hireContractorToolEntry.invoke` -> `bookContractor`.
- **Engine mutation:** appends `contractor_booking` to `scheduled[]`; no cash at booking.
- **Scheduler/Night caller:** `settleDueContractorBookings` consumes the booking at Night.
- **Persisted state/invariants:** scheduled item shape checked by `assertScheduledItems` (`invariants-extra.ts:757-778`); the locked cost is a NAV payable (`scoring.ts:1565-1575`).
- **Observation:** booking rows (`observe-views.ts:5431-5505`).
- **Ledger/NAV settlement:** none at booking; payable in NAV; cash at settlement.
- **Exact source symbols:** `bookContractor`, `contractorAvailableCrewDays`, `nextWeekWithCapacityFor`, `bookedCrewDaysForWeek`, `contractorContext`.
- **Evidence class:** source-verified.

## Assessment

Partial. Field validation, the phase gate, the quote floor, the capacity cap and the persisted terms are all real, and an offer cannot buy capacity. But the capacity that the gate sees is incomplete: immediate hires leave no drawdown (CCH-H1), a multi-week window is checked only in its first week (CCH-H2), a next-year window is checked against this year's bookings (CCH-H4), and `nextAvailableWeek` can point at a week the physical cap will refuse (CCH-M11). Booking ids are also recycled, which interacts with settlement dedupe (CCH-H8).
