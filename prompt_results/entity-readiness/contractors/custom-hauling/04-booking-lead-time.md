# Stage 4 — Booking, lead time and capacity

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, 4 crew-days) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Partially functional.** Validation and persistence of a future booking are real; capacity checking covers only the first week, and the `acres` argument is silently discarded.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 4.1 | A nonexistent `fieldId` is rejected | source-verified | `hire-contractor.ts` (285–288) → `UNKNOWN_FIELD` |
| 4.2 | Only phases `M/A/E` can call the tool | source-verified | `hire-contractor.ts:205`; dispatcher phase gate (`dispatcher.ts:1178-1192`) |
| 4.3 | Fractional/non-positive/oversized acres are rejected | source-verified | `hire-contractor.ts` (349–369) → `VALIDATION_ERROR` / `CAPACITY_EXCEEDED` |
| 4.4 | `crewDays = max(1, ceil(acres/10))` | source-verified | `hire-contractor.ts` (501, 715) with `acres = field.acres` (372) |
| 4.5 | A higher offer cannot create capacity | source-verified | `bookContractor` never reads `offeredRateCents` (`contractor-capacity.ts:363-436`); the handler charges the quote and echoes a higher offer (`hire-contractor.ts:584-612, 752-776`) |
| 4.6 | 0% remaining returns `CONTRACTOR_UNAVAILABLE` specifically and non-destructively | source-verified | `bookContractor` (401–435); `hire-contractor.ts` (558–579, 726–747). The only state delta is one refusal notice; no cash, fields, inventory or scheduled item changes |
| 4.7 | A successful booking persists week, field, acres, service and locked cost | source-verified | `hire-contractor.ts` (641–673): `dueDay`, `dueYearIndex`, `productId`, `quantity` (crew-days), `supplierId`, `acres`, `weekIndex`, `ratePerAcreCents`, `amountCents`, `effectKind`, `contractorSpec` |
| 4.8 | The recorded-only nature is persisted with the booking rather than inferred | source-verified | `effectKind: 'recorded_only'` (651); settlement also falls back by service id (`coop-system.ts:1393-1398`) |
| 4.9 | The 9-week-ahead booking scan described by the prompt exists | source-verified | **No**: the quote surface is 8 weeks (`machinery.ts:659`), the horizon check is `startWeek > currentWeek + 7` (`hire-contractor.ts:503`), and both scan loops run 8 weeks (`hire-contractor.ts:172-197`, `contractor-capacity.ts:420-429`). `lat.md/tests/unit-root.md` documents the 8-week horizon as intended |
| 4.10 | A caller-requested smaller acreage is honoured or echoed | source-verified | **Fail**: `acres` is validated then replaced by `field.acres` (372) with no `ignoredArgs` entry (HL-M5) |
| 4.4b | Every booked week is capacity-checked | source-verified | **Fail**: the default `endDay = min(365, startDay+7)` (`hire-contractor.ts:420-437`) spans two weeks, and `bookedCrewDaysForWeek` splits the crew-days across them (125–139), but `bookContractor` is called only for `startWeek` (546–557) (HL-M4) |
| 4.11 | A booking for a future year draws down that year's pool at booking time | source-verified | **Fail**: `bookedCrewDaysForWeek` filters `(item.dueYearIndex ?? clock.yearIndex) === state.clock.yearIndex` (`hire-contractor.ts:118-124`), while `bookingYearIndex` may be `yearIndex + 1` (497–500) (HL-M3) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor` `{service, field_id, start_day, end_day, book_only, acres, rateCentsPerAcre, boundary_id, grade, cancellation_pct}`. |
| Registration and availability predicate | `M/A/E`, `externalLaborAllowed`. |
| Handler | `hireContractorToolEntry` booking branch (379–713). |
| Engine mutation | `bookContractor` (checks pool), then `state.scheduled` append. No cash at booking. |
| Scheduler/Night caller | `settleDueContractorBookings` at Night charges `amountCents`, grants +2, removes the item. |
| Persisted state and invariants | `ScheduledItemState` with `contractorSpec`; `assertScheduledItems` checks positive `amountCents`/`quantity`, known service, real field. It does not check `dueDay` range, `weekIndex`, `acres`, `ratePerAcreCents`, `effectKind` or the `amountCents = round(rate × acres)` identity (HL-L9). `maxContractorTerms` = 32. |
| Observation/alert | Booking row (`observe-views.ts:5431-5505`); deadlines (`observe-alerts.ts:546-572`); no hauling-specific alert (HL-L4). |
| Ledger/NAV settlement | No posting at booking; NAV carries the locked cost as an obligation until settlement (`scoring.ts:1565-1575`). |
| Exact source symbols | `hireContractorToolEntry`, `bookContractor`, `nextWeekWithCapacityFor`, `bookedCrewDaysForWeek`, `contractorSpec`. |
| Evidence class | source-verified. |

## Detail

The booking boundary is careful about *identity*: it requires a real field, a known service, whole acres, a valid start/end window inside the year, a future start day, no overlapping window for the same service and field, the published 25% cancellation term, a cap of 32 live contractor bookings, and a start week inside the published 8-week market. It also refuses a below-quote offer before pricing and never lets a higher offer change the locked cost.

The capacity check is where it is thin. `bookContractor` receives only `startWeek`; the crew-day split across the second week exists only in `bookedCrewDaysForWeek`, which is read by *later* bookings, not by this one. Because the default window is eight days long, every default booking is in that position. Separately, the year filter in `bookedCrewDaysForWeek` means a booking made for next year's week does not draw down that week's pool until the clock enters that year. And the `acres` argument is validated (fractional and over-field values rejected) only to be replaced by the whole field, so an agent that asks for 10 acres of a 40-acre field pays for 40 without being told.

## Findings raised

- HL-M3 (Medium) — cross-year capacity drawdown.
- HL-M4 (Medium) — multi-week booking checked on one week only.
- HL-M5 (Medium) — `acres` validated then discarded without an `ignoredArgs` echo.
- HL-L9 (Low) — booking invariants do not validate the spec or its arithmetic.
- HL-L10 (Low) — documentation says 9-week scan; source is 8 weeks.
