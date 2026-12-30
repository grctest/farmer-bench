# Stage 04 — Booking, lead time and capacity

**Status:** Pass with 8-week (not 9-week) scan note. **Evidence class:**
source-verified.

## Intent

`bookContractor` / `hire_contractor` must:
- reject a nonexistent `fieldId`;
- reject phases outside M/A/E;
- enforce integer acres and `crewDays = max(1, ceil(acres/10))`;
- reject a 0%-capacity week with a specific, non-destructive
  `CONTRACTOR_UNAVAILABLE`;
- never let a higher offer create capacity;
- persist week / field / acres / service / locked cost with recorded-only
  semantics.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Missing `service` rejected | `VALIDATION_ERROR` field `service`, message names `service:trucking` — `hire-contractor.ts` | source-verified |
| Invalid service rejected | `UNKNOWN_SERVICE` with `validServices` list | source-verified |
| Unknown field rejected | `UNKNOWN_FIELD` `{ fieldId }` | source-verified |
| Field energy site rejected | `FIELD_IS_ENERGY_SITE` | source-verified |
| Phase gate | tool `phase: 'M/A/E'`; dispatcher `PHASE_NOT_ALLOWED` at Night | source-verified |
| Integer acres | `Number.isSafeInteger(requestedAcres)`; `VALIDATION_ERROR` field `acres` | source-verified |
| Acres cap | `requestedAcres > field.acres` → `CAPACITY_EXCEEDED` | source-verified |
| **Acres override** | `const acres = field.acres` — a smaller request is silently billed at full field (F-02) | source-verified |
| Crew-days | `Math.max(1, Math.ceil(acres / 10))` — `hire-contractor.ts` | source-verified |
| Exhausted capacity | `bookContractor` returns `ok:false`, `code:'CONTRACTOR_UNAVAILABLE'`, `nextAvailableWeek`; handler appends notice | source-verified |
| RangeError at 0% | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` at `remainingCapacityPct <= 0`; live tool paths guard `remainingCapacityPct > 0` before quoting and return the result-code path instead | source-verified |
| No capacity from offer | `offeredRateCents` only stored in `offeredRateIgnoredCents`; availability checked before rate; quote charged | source-verified |
| Future booking persisted | `state.scheduled` item with `id`, `dueDay`, `dueYearIndex`, `amountCents`, `productId`, `quantity`, `supplierId`, `effectKind`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec` | source-verified |
| Booking horizon | `absoluteWeek > currentAbsoluteWeek + 7` → `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek` | source-verified |
| Overlap guard | `WINDOW_OVERLAP` across same service/field/year window | source-verified |
| Booking cap | `BOOKING_LIMIT_EXCEEDED` at `FOUNDATION_BOUNDS.maxContractorTerms` | source-verified |
| Same-day rejected | `startDay === state.clock.day` → `VALIDATION_ERROR` | source-verified |
| Cancellation term validated | `cancellationPct` accepted only at 0.25 | source-verified |
| Multi-week capacity | per-week `availableCrewDays` checked for every week the window spans | source-verified |
| Immediate trucking requirement | requires `lotId` + `bushels` even though no grain moves; message says "contractor hauling needs ... to move" (F-06) | source-verified |

## Complete trace (stage 04)

- **Public tool / action** — `hire_contractor` (M/A/E), `cancel_contractor_booking`
  (M/A/E), `get_contractor_market` (`*`).
- **Schema** — required alternatives `service|operation` and
  `fieldId|field_id`; optional `acres`, `startDay`, `endDay`, `bookOnly`,
  `rateCentsPerAcre`, `cancellationPct`, `boundaryId`, `grade`, `lotId`,
  `bushels`, `dest`, `cropId`, `seedUnits`, `seedUnit`, `seedLotId`.
- **Availability** — `available: externalLaborAllowed`; registry filter; dispatcher
  `EXTERNAL_LABOR_DISABLED`.
- **Handler** — `hireContractorToolEntry.tool.invoke` (future branch and
  immediate branch); `cancel_contractor_booking` handler in `machinery.ts`.
- **Engine mutation** — append `ScheduledItemState` via `bookContractor` result
  (validated in handler); no mutation on refusal except the notice.
- **Scheduler/Night caller** — `settleDueContractorBookings` is called from
  `labor-system.ts#runNightDomainPasses`; due when
  `dueYearIndex*365 + dueDay <= now`.
- **Persisted state / invariants** — `assertScheduledItems` requires safe
  integer positive amount/quantity, known service id, and a field in
  `state.fields`; composite identity uniqueness `(dueYearIndex, supplierId, id)`.
- **Observation / alert** — `contractor.bookings` maps the persisted booking
  (weekIndex, crewDays, crewDaysByWeek, ratePerAcre, lockedCostCents,
  cancellationPenaltyCents, recordedOnly, nextEnablingTool).
- **Ledger / NAV** — no cash at booking; NAV counts `amountCents` as an
  outstanding obligation until settlement (`scoreFarmRun` →
  `outstandingObligationsCents` → `bookedContractorCents`).
- **Exact source symbols** — `bookContractor`, `nextWeekWithCapacityFor`,
  `nextWeekWithCapacity`, `bookedCrewDaysForWeek`, `contractorContext`,
  `nextAvailableWeekForService`, `hireContractorToolEntry`.

## Defects

- **F-01 (Low)** — 8-week scan, not 9-week (see stage 03).
- **F-02 (Medium)** — `hire_contractor` overrides a smaller requested acreage to
  `field.acres` for all services including recorded-only `trucking`, with no
  `ignoredArgs` disclosure; an agent booking 10 of 100 acres is charged 100.
  Proposed fix: price recorded-only services on `requestedAcres` (and persist
  it), or explicitly echo `acresRequested`/`acresBilled` and a reason. Positive
  regression: 10-acre trucking request on a 100-acre field yields
  `lockedCostCents = quotedRatePerAcre * 10` and `crewDays = 1`. Negative
  regression: 101-acre request returns `CAPACITY_EXCEEDED` with no scheduled
  item.
- **F-06 (Low)** — immediate trucking requires a `lotId` + positive `bushels`
  that are never consumed and whose rejection message refers to "hauling ...
  to move". Fix: for `recordedOnly` trucking, either drop the lot requirement
  or reword to "recorded bushels (not moved)” and echo them; keep the delivery
  gate on `haul_load`.
