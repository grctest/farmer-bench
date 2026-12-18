# Stage 4 - Booking, lead time and capacity

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Partial.** Integer acres, `crewDays = max(1, ceil(acres/10))`, a real field, the `M/A/E` phase gate, the eight-week horizon, non-destructive `CONTRACTOR_UNAVAILABLE`, durable booking terms and recorded-only semantics are all present. Three defects: the validated `acres` is then replaced by whole-field acreage without disclosure (BAL-03); a past `startDay` is accepted and books against the wrong crop year (BAL-04); and the published "next week with capacity" is computed without the physical cap that the booking gate enforces (BAL-05).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor` required alternatives `[service|operation]`, `[fieldId|field_id]` | order 72, `M/A/E` | `hireContractorToolEntry` | - | - | - | - | - | `src/farmbench/tools/registry.ts` lines 516-519 | source-verified |
| Reachable | `service:'baling'`, real `fieldId`, integer acres | external labour allowed; field exists | handler lines 285-369 | - | - | - | - | - | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | source-verified |
| Executed | booked window | `startDay`/`bookOnly`; horizon `<= currentWeek+7` | handler lines 379-713 | append `contractor_booking` | `settleDueContractorBookings` | `contractor_booking` + `contractorSpec`; `assertScheduledItems` | booking alert | posts at Night | `#bookContractor` | source-verified |
| Executed | immediate | no `startDay` | handler lines 714-1316 | no booking | - | completed order only | - | posts immediately | `#hireContractorToolEntry` | source-verified |
| Effective | - | - | capacity gate uses physically capped days | - | - | - | - | rate is state-derived | `src/farmbench/engine/contractor-capacity.ts#contractorAvailableCrewDays` | source-verified |
| Observable | - | - | - | - | - | - | `nextAvailableWeek`, `nextWeekWithCapacity`, `remainingCapacityPct`, `availableCrewDays` | - | `#nextWeekWithCapacityFor` | source-verified |
| Settled | - | - | - | - | - | booking persisted across ticks and year boundary via `dueYearIndex` | - | NAV obligation + cash at settlement | `src/farmbench/engine/scoring.ts#outstandingObligationsCents` | source-verified |

## Trace

### 1. Entry validation

- `service` is required and checked against a local nine-id list (`hire-contractor.ts` lines 211-246), returning `UNKNOWN_SERVICE` with `validServices` otherwise.
- `fieldId` must name a real field: `UNKNOWN_FIELD` (`285-288`). Energy-site and enterprise-use fields are separately refused (`289-305`).
- `acres` must be a positive safe integer (`349-362`) and may not exceed field acres (`363-369`).
- **Then** `const acres = field.acres` (`372`) for every service, immediate and booked. The caller's smaller request is silently discarded: no `ignoredArgs`, no notice, and the locked cost and crew-days use the whole field. This is BAL-03.

### 2. Booked window

- `bookOnly` without `startDay` is refused (`247-260`).
- `startDay` must be 1..365 and **not equal to today** (`396-419`). Nothing rejects `startDay < clock.day`.
- When `startDay < clock.day`, `bookingYearIndex = clock.yearIndex + 1` (`496-500`) while `startWeek` is still derived from the past day and capacity is checked against the current year's quote context (`bookedCrewDaysForWeek` filters `dueYearIndex === clock.yearIndex`, lines 113-140). The item is then due next year while overlapping bookings are compared day-only, ignoring year (`438-469`). This is BAL-04.
- `endDay` defaults to `min(365, startDay + 7)` (`420-437`). A booking therefore commonly spans two weeks. `bookedCrewDaysForWeek` splits `crewDays` across every covered week (`125-139`), but the capacity gate checks only the start week (`546-557`), and an explicit long `endDay` can reserve crew-days in dozens of weeks that were never checked. Folded into BAL-04/BAL-05.
- Overlapping same-service/same-field windows are refused with `WINDOW_OVERLAP` (`438-469`).
- A supplied `cancellationPct` must equal 0.25 (`470-485`).
- At most 32 contractor bookings are retained (`FOUNDATION_BOUNDS.maxContractorTerms`; `486-495`).
- Beyond `currentWeek + 7` the handler returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek`, a hint and a notice (`503-537`).

### 3. Capacity check

`bookContractor` (`contractor-capacity.ts` lines 358-436):

1. builds per-week context (own booked days + contractor score, lines 379-388);
2. computes `remainingCapacityPct` after the reputation factor (`389-393`);
3. computes `availableCrewDays = contractorAvailableCrewDays(...)`, which is `min(floor(adjustedPct/100 * pool), floor(physicalFreePct/100 * pool))` (`460-477`), so standing can never exceed the physical free days;
4. succeeds only when `remaining > 0 && crewDays <= availableCrewDays` (`401-417`);
5. on failure scans eight candidate weeks through `nextWeekWithCapacityFor` (`418-435`).

`nextWeekWithCapacityFor` (`250-280`) uses `contractorAdjustedRemainingPct` but **not** the physical cap, so at contractor standing above 50 it can name a week the booking gate will refuse. `contractorMarketView`'s `nextAvailableWeek` (`machinery.ts` lines 490-494) and `hire-contractor.ts#nextAvailableWeekForService` (`172-197`) have the same gap. This is BAL-05. The simpler `nextWeekWithCapacity` (`contractor-capacity.ts` lines 236-248) only checks that remaining capacity is above zero; it is used for the combine-harvest observation row (`observe-views.ts` lines 5604-5607) and has no baling caller.

### 4. Offer handling

For booked hires the offered rate is validated against the quote (`hire-contractor.ts` lines 584-601); for immediate hires the same check is at `752-771`. Below-quote or fractional offers return `VALIDATION_ERROR` with `quotedRatePerAcre`; above-quote offers are echoed in `ignoredArgs` and the published quote is charged (`602-613`, `772-776`). `bookContractor` itself never reads the offer (`contractor-capacity.ts` lines 363-374).

### 5. Persistence

The booking item stores `id`, `dueDay`, `dueYearIndex`, `kind:'contractor_booking'`, `amountCents`, `productId`, `quantity` (crew-days), `unit`, `supplierId` (field), `effectKind`, `acres`, `weekIndex`, `ratePerAcreCents` and the written `contractorSpec` (`hire-contractor.ts` lines 641-673). `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` (lines 753-775) checks positive integer amount and quantity, a known service and a real field. It does not check that `weekIndex`, `crewDays`, `acres` and `amountCents` agree with each other or with `contractorSpec` (BAL-13).

### 6. Non-destructive failure

On a capacity failure the handler returns the input state plus a refusal notice - no cash, no booking, no field change (`hire-contractor.ts` lines 558-579 and 726-747). On a below-quote offer it returns the input state unchanged (`586-601`). The pure `contractorRate` `RangeError` cannot mutate anything.

## Findings

- BAL-03 (High) - `acres` overwritten by whole-field acreage.
- BAL-04 (Medium) - past `startDay` accepted; year-blind drawdown and overlap.
- BAL-05 (Medium) - hints/readouts omit the physical cap the gate applies.

## Not re-probed

The success and refusal paths are read from source. No fixed-seed dispatcher call was made, so no booking was observed at runtime.
