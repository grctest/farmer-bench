# Findings and fixes - custom baling (`baling`)

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence classes: **source-verified** unless noted. No runtime probe, no test execution.

**Counts: 1 Critical, 3 High, 6 Medium, 7 Low.**

| Id | Severity | Title |
|---|---|---|
| BAL-01 | Critical | Land sale leaves field-bound work orders/bookings and crashes the Night invariant |
| BAL-02 | High | Hired baling crew-days never substitute for a baler/operator or reach production |
| BAL-03 | High | `acres` is silently replaced by whole-field acreage |
| BAL-06 | High | Booking-id reuse duplicates notices or strands settlement |
| BAL-04 | Medium | Past `startDay` is accepted and books the wrong crop year |
| BAL-05 | Medium | One pool, many disagreeing capacity authorities |
| BAL-07 | Medium | `get_shared_market` omits baling |
| BAL-08 | Medium | Baling hire has no windrow/residue/curing gate or moisture disclosure |
| BAL-09 | Medium | Immediate hire persists no booking or crew-day drawdown |
| BAL-10 | Medium | Standing leaks into the rate curve |
| BAL-11 | Low | `Observation` type omits five service quote blocks |
| BAL-12 | Low | Provider schema omits handler-read hire arguments |
| BAL-13 | Low | Duplicated service tables; untyped/unvalidated booking spec |
| BAL-14 | Low | `get_contractor_rate` cannot express `service` |
| BAL-15 | Low | Spec's 9-week scan is an 8-week surface |
| BAL-16 | Low | Booked hire response omits `cashPosted`/settlement day |
| BAL-17 | Low | Two-argument cancellation helper is a 10x unit trap |

---

## BAL-01 - Critical - Land sale leaves field-bound work orders/bookings and crashes the Night invariant

**Evidence class:** source-verified.

**What is wrong.** `sell_land` removes every field of the sold parcel but leaves work orders and scheduled contractor bookings that reference those fields. The Night invariant hub then throws.

**Evidence.**
- `src/farmbench/tools/registry/leases.ts#sell_land` invoke removes fields: `fields: state.fields.filter((field) => field.parcelId !== parcelId)` (lines 1262-1267). It guards only a growing annual crop stand (lines 1090-1117), not work orders or bookings.
- `src/farmbench/engine/state/invariants.ts#assertWorkOrders` throws `work order ... references unknown field` (lines 928-932).
- `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` throws `scheduled contractor booking ... is invalid` when `supplierId` is no longer a field (lines 767-769).
- Both crash paths are reachable after a `hire_contractor` baling call: the immediate path appends a completed `bale_straw` order bound to the field (`hire-contractor.ts` lines 1232-1260), and the booked path persists a `contractor_booking` with `supplierId` = field (`641-673`). `sell_land` is legal on an owned parcel with no growing stand, e.g. after buying out the starting lease (`buy_land`, `leases.ts` lines 951-1010).

**Fix.** In `src/farmbench/tools/registry/leases.ts#sell_land`, before posting, collect the parcel's field ids and refuse with `PRECONDITION_FAILED` when any work order (including terminal) or `contractor_booking` references them, naming `cancel_work_order`/`cancel_contractor_booking` as enabling tools; or retire those records atomically in the sale. Do not weaken `assertWorkOrders`/`assertScheduledItems`.

**Positive regression.** Buy out the starting lease, hire baling on `F-001`, then `sell_land` the parcel: the sale is refused with the dangling ids and an enabling tool, state unchanged; after cancelling the records the sale succeeds and the next Night close passes invariants.

**Negative regression.** A parcel with no work orders or bookings still sells, posts closing costs and the capital gain, and removes exactly its own fields.

---

## BAL-02 - High - Hired baling crew-days never substitute for a baler/operator or reach production

**Evidence class:** source-verified.

**What is wrong.** A baling hire records crew-days and cost, but no scheduler capacity, work-order binding or forage settlement ever consumes them. The farmer still needs an owned baler and an operator to bale.

**Evidence.**
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives crew from `1 + employed hands`, machines from the fleet and trucks from grain trucks; it has no contractor reference (grep of the whole `scheduler` directory finds `contractor` only in an unrelated enabling hint, `scheduler/index.ts` line 1396).
- `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` returns state for `recorded_only` (lines 994-1000), and `contractorBookingWorkOrder` (852-894) is never called for baling.
- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` creates ordinary work orders (lines 211-224) that must be activated with a machine and operator through `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore` (lines 2656-2731).
- `hire-contractor.ts`: the immediate baling order is minted `complete` with `machineId: null, operatorId: null` (lines 1232-1260) and is skipped by `machinery-system.ts` (lines 1227-1254).
- `RECORDED_ONLY_CONTRACTOR_SERVICES` (lines 68-72) documents the classification, but "recorded only" is implemented as "does nothing" rather than "does the work through a recorded crew".

**Fix.** Bind hired capacity to work: add contractor crew-days from live bookings to `capacityResourcesForState`, and in `activateOperationWorkOrder` allow a booking-bound virtual contractor machine/operator when an order's `effectData.bookingId` names a live booking for that service/field/week; or settle baling in `coop-system.ts#settleDueContractorBookings` through the existing `applyForageWorkOrderCompletion`/`baleForage` authority for a ready windrow, marking the booking performed. Keep the recorded-only semantics for services that truly move nothing.

**Positive regression.** Book baling on a ready alfalfa windrow with no owned baler: at Night one hay lot is minted with moisture-derived quality and the booking is consumed; `get_action_capacity` shows the contractor slot without adding an owned machine slot.

**Negative regression.** A wet windrow (`moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT`) mints no lot, the windrow is retained, and no booking is marked performed; owned-fleet capacity is unchanged.

---

## BAL-03 - High - `acres` is silently replaced by whole-field acreage

**Evidence class:** source-verified.

**What is wrong.** `hire_contractor` validates a caller `acres` and then charges the whole field for every service, without echoing the ignored value or saying so in the result or description.

**Evidence.** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` validates `requestedAcres` (lines 349-369) then `const acres = field.acres;` (line 372) feeds `crewDays` (501/715) and `lockedCostCents = round(ratePerAcre * acres)` (613/777). No `ignoredArgs` entry is produced for acres (only for rate, lines 605-612/772-776). `acres` is an advertised schema key (`fallbackArgKeysFor('hire_contractor')`).

**Fix.** In `hire-contractor.ts`, either keep `requestedAcres` for baling (and any partial-field service) when it is below field acres, or, if whole-field pricing is intended, return `ignoredArgs: { acres: requestedAcres }`, `chargedAcres`, and document "whole-field only" in the tool description.

**Positive regression.** `hire_contractor {service:'baling', fieldId:'F-001', acres:2}` on a 40-acre field charges 2 acres and books 1 crew-day (or explicitly reports `acres` ignored and charges 40).

**Negative regression.** `acres: 41` still returns `CAPACITY_EXCEEDED`, `acres: 0.5` still returns `VALIDATION_ERROR`, and an omitted `acres` still defaults to the field.

---

## BAL-06 - High - Booking-id reuse duplicates notices or strands settlement

**Evidence class:** source-verified.

**What is wrong.** Booking ids are allocated from live items only. After removal the same id is reissued, which can duplicate an invariant-checked notice id, permanently block settlement through the notice guard, or suppress an uncovered payable through a reused once key.

**Evidence.**
- Allocation: `hire-contractor.ts` lines 615-621 (`usedBookingIds` from live `existingBookings`).
- Forfeiture notice id: `NOTICE-CONTRACTOR-FORFEIT-${item.id}` (`coop-system.ts` line 796); notices must be unique (`invariants.ts` lines 1394-1397).
- Settlement guard: `if (next.notices.some((notice) => notice.id === noticeId)) continue;` with `noticeId = NOTICE-CONTRACTOR-BOOKING-${item.id}` (`coop-system.ts` lines 1154-1155).
- Uncovered once key: `contractor_booking_forfeiture:${item.id}` (`coop-system.ts` line 780; `obligations-night.ts` lines 330-338).

**Fix.** Allocate booking ids from a persisted high-water sequence (e.g. `programsState.funds['contractor_booking_seq']` via `nextSequenceAfter`) instead of scanning live items, and mint the forfeiture notice with `stableNoticeId`/`uniqueNoticeId`.

**Positive regression.** Book baling day 20, cancel, rebook day 20, cancel again: the two bookings have different ids and notices; the Night invariant passes; each penalty posts exactly once.

**Negative regression.** Cancelling an unknown id still returns `UNKNOWN_BOOKING`, and a settled booking still cannot be cancelled twice.

---

## BAL-04 - Medium - Past `startDay` is accepted and books the wrong crop year

**Evidence class:** source-verified.

**What is wrong.** Only `startDay === today` is rejected. A past `startDay` rolls `dueYearIndex` to next year while capacity, overlap and drawdown read this year's days.

**Evidence.** `hire-contractor.ts`: same-day check (lines 410-419), `bookingYearIndex = startDay < clock.day ? yearIndex + 1 : yearIndex` (496-500), capacity context filtered to the current year in `bookedCrewDaysForWeek` (113-140), year-blind overlap comparison (438-469), and only the start week's capacity checked (546-557) although `endDay` may span many weeks.

**Fix.** Require `startDay > state.clock.day` (or an explicit `nextYear: true` flag); when rolling a year, quote and validate against `bookingYearIndex` for every covered week; compare overlaps on the absolute day `(dueYearIndex, startDay)`; either confine `endDay` to the capacity-checked window or check every covered week.

**Positive regression.** `startDay` yesterday returns `VALIDATION_ERROR` naming the next valid day; an explicit next-year booking draws next year's pool and settles on its due year.

**Negative regression.** A normal future `startDay` still books and settles; same-day is still rejected.

---

## BAL-05 - Medium - One pool, many disagreeing capacity authorities

**Evidence class:** source-verified.

**What is wrong.** The same service/week is re-derived by seven readouts with different inputs, and the "next bookable week" hints omit the physical cap the booking gate applies.

**Evidence.**
- Gate caps at physical free days: `contractor-capacity.ts#contractorAvailableCrewDays` (lines 460-477).
- Hints do not: `#nextWeekWithCapacityFor` (250-280), `hire-contractor.ts#nextAvailableWeekForService` (172-197), `machinery.ts#contractorMarketView nextAvailableWeek` (490-494), observation `nextAvailableWeek`/`nextWeekWithCapacity` (`observe-views.ts` lines 5726-5730).
- `contractorMarketView` publishes `bookedCrewDays = round(pool * (1 - adjusted/100))`, folding standing into booked days and contradicting `seededBookedCrewDays` in the same row (`machinery.ts` lines 478-482).
- Multi-week bookings are split across weeks for the gate (`bookedCrewDaysForWeek`) but attributed wholly to one week in observation/shared market (`observe-views.ts` lines 5431-5465; `foundation.ts` lines 940-949 and 976-985).
- `get_competitors` multiplies remaining capacity by the arena share (100/(100+120) = 45.45% at opening), while hire and all other quotes ignore it (`advanced-systems.ts` lines 2979-2988 and 3042-3067; `competitor-arena.ts` lines 236-241).
- `crewPoolStatus` reads only the seeded quote, ignoring standing and the farm's bookings (`workforce.ts` lines 1239-1273); `replacementPoolCrewDays` uses the legacy `contractorCapacityPct` x combine base (`shop.ts` lines 727-737).

**Fix.** One canonical view in `contractor-capacity.ts` (pool, seeded booked, farm booked spread by week, physical free, allocation factor, adjusted pct, bookable crew-days) consumed by every readout; make hint scans use `contractorAvailableCrewDays`; drop the arena scaling from the hire-facing readout or label it a separate NPC context.

**Positive regression.** At standing 100 with 16.7% physical remaining, a 6-crew-day request is reported not bookable by every readout, and `get_machinery_status` booked days equal seeded + farm bookings.

**Negative regression.** At standing 50 the same week's numbers are unchanged, and an unknown service still fails validation.

---

## BAL-07 - Medium - `get_shared_market` and `get_competitors` omit baling

**Evidence class:** source-verified.

**What is wrong.** The shared-market tool's service enum and capacity table exclude `baling`, so an agent cannot quote the baling pool there, although the tool claims per-service capacity and baling is a published service id. The competitor capacity table maps the same list and also omits baling.

**Evidence.** `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` (lines 178-187) omits `baling`; `foundation.ts#get_shared_market` schema enum (lines 218-239) and handler validation (1238-1253) reject it; the capacity lists in `foundation.ts` (sharedMarketReport) and `advanced-systems.ts#get_competitors` (lines 3042-3067) map that same list.

**Fix.** Derive `PUBLISHED_CONTRACTOR_SERVICES` from `CONTRACTOR_SERVICE_IDS` (or add `baling`) in `advanced-systems.ts`, so the schema enum, handler and capacity rows all include it.

**Positive regression.** `get_shared_market {service:'baling'}` returns an 8-week baling block, and `contractorCapacity` has all nine services.

**Negative regression.** `service:'not_a_service'` still returns `VALIDATION_ERROR` with `allowedServices`.

---

## BAL-08 - Medium - Baling hire has no windrow/residue/curing gate or moisture disclosure

**Evidence class:** source-verified.

**What is wrong.** The hire accepts any existing field, with or without balable material, and never reports moisture. The real owned baling paths refuse those states. The alert then points to `manage_forage`, which the hired crew cannot operate.

**Evidence.** `hire-contractor.ts` baling branch has no forage/residue check (lines 285-372 and 861-1210). Owned gates: `registry-work-orders.ts` lines 1167-1181 (`NO_RESIDUE` below `MIN_BALE_RESIDUE_KG_HA = 300`, `crop-operations.ts` line 132) and `registry-work-order-forage.ts` lines 124-210 (windrow required) plus `forage.ts` lines 1001-1022 (wet/severe refusal). Alert text: `observe-alerts.ts` lines 2937-2941. `nextEnablingTool` is `manage_forage` (`hire-contractor.ts` lines 694-699; `contractor-capacity.ts` lines 54-70).

**Fix.** In the baling branch, require a live windrow in `ready`/salvage state (or sufficient residue for straw), echo moisture, quality, rain hits and the safe band, and refuse otherwise with `FORAGE_NOT_READY`/`NO_RESIDUE` and enabling tool `manage_forage`. Align the hint with a path the crew can actually run (see BAL-02).

**Positive regression.** Hire on a cured windrow returns `OK` with `moisturePct`, `qualityPct` and the safe band, and (with BAL-02) the bale is settled.

**Negative regression.** Hire on a wet windrow or a bare field is refused with no cash movement and the windrow retained.

---

## BAL-09 - Medium - Immediate hire persists no booking or crew-day drawdown

**Evidence class:** source-verified.

**What is wrong.** The immediate path creates no scheduled item. Its week, crew-days and locked cost exist only in the transient tool result; the pool is never drawn down, so repeated hires in one week all see full capacity.

**Evidence.** `hire-contractor.ts` lines 714-1316: `bookContractor` is called, then only a ledger posting and a completed order are written. `bookedCrewDaysForWeek` counts `contractor_booking` items only (lines 113-140). `recordedOnlyContractorBookingsForState` filters `effectKind === 'recorded_only'` scheduled items (`workforce.ts` lines 1326-1344), so immediate hires are invisible there and in `Observation.contractor.bookings`.

**Fix.** Persist a settled booking record (or a per-week drawdown entry) for immediate hires with service/field/week/acres/crew-days/locked cost/rate/effectKind, count it in `bookedCrewDaysForWeek`, and disclose it in observation.

**Positive regression.** Two immediate 40-acre baling hires in the same week show the second quote/available days drawn down by the first.

**Negative regression.** A refused capacity check persists nothing and moves no cash.

---

## BAL-10 - Medium - Standing leaks into the rate curve

**Evidence class:** source-verified.

**What is wrong.** Reputation-adjusted remaining capacity is used as the booked share for pricing, so standing lowers the per-acre rate as well as raising allocation. The design says standing is a priority/allocation signal applied to capacity.

**Evidence.** `contractor-capacity.ts#bookContractor` lines 389-405 price from `contractorAdjustedRemainingPct`; `#reputationAdjustedContractorCapacityPct` lines 529-547; `contractorRate` in `commercial-helpers.ts` lines 16-29; `machinery-labor.md#Contractor capacity` says standing is only a priority signal.

**Fix.** Price from physical remaining (`contractorRemainingCapacityPct(quote.poolCrewDays, quote.bookedCrewDays + own)`), and apply the reputation factor only to `contractorAvailableCrewDays`/queue priority. Keep `contractorAllocationFactor` published as an allocation signal.

**Positive regression.** At identical physical remaining, standing 0 and 100 quote the same baling rate, while bookable crew-days still differ (0.8x vs 1.2x capped by physical).

**Negative regression.** An above-quote offer is still ignored, and a 0%-remaining week still cannot be booked at any standing.

---

## BAL-11 - Low - `Observation` type omits five service quote blocks

**Evidence class:** source-verified.

**What is wrong.** The producer emits quote blocks for all nine services, but the declared `Observation.contractor.quotes` interface lists only four.

**Evidence.** `src/farmbench/engine/observe.ts` lines 3289-3328 (spraying, combineHarvest, till, drill) versus `observe-views.ts` lines 5738-5808 (also plant, hauling, tiling, baling, trucking).

**Fix.** Type `quotes` as `Partial<Record<ContractorService, ContractorQuoteView>>` or enumerate all nine in `observe.ts`.

**Positive regression.** `observation.contractor.quotes.baling` typechecks and equals `get_contractor_market`'s week-0 baling row.

**Negative regression.** The four existing keys keep their current shape and values.

---

## BAL-12 - Low - Provider schema omits handler-read hire arguments

**Evidence class:** source-verified.

**What is wrong.** The generated `hire_contractor` schema advertises only part of what the handler reads.

**Evidence.** `input-schema-fallbacks.ts#fallbackArgKeysFor` lines 1401-1420 plus `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` lines 1377-1397 versus handler reads in `hire-contractor.ts`: combine settings and header (923-947), `expiredStockOverride` (1078-1081), seed aliases (632-640), spray rate aliases (1001-1005). Missing from the schema: `headerId`/`header_id`/`header`, `cylinderConcaveMm`/`cylinder_concave_mm`/`cylinderConcave`, `fanRpm`/`fan_rpm`/`fanSpeed`, `groundSpeedKph`/`ground_speed_kph`/`groundSpeed`, `rotorSpeedRpm`/`rotor_speed_rpm`/`rotorSpeed`, `sieveOpeningMm`/`sieve_opening_mm`, `expiredStockOverride`/`expired_stock_override`, `seed_units`, `seed_lot_id`, `rateLPerAc`.

**Fix.** Add them to `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS.hire_contractor` (or delete the handler branches if not intended).

**Positive regression.** `exportToolSchemas()` includes `headerId` and `expiredStockOverride` for `hire_contractor`, and a dispatched call carrying them reaches the harvest/spray branches.

**Negative regression.** An unknown key is still rejected by the closed schema.

---

## BAL-13 - Low - Duplicated service tables; untyped/unvalidated booking spec

**Evidence class:** source-verified.

**What is wrong.** Several copies of the same catalog exist, and the persisted booking spec is partly outside its declared type and arithmetic checks.

**Evidence.**
- `CONTRACTOR_SERVICE_LABELS` in both `contractor-capacity.ts` (lines 39-52) and `machinery.ts` (413-425); the local `CONTRACTOR_SERVICES` (401-411) duplicates `CONTRACTOR_SERVICE_IDS`.
- `RECORDED_ONLY_CONTRACTOR_SERVICES` (`hire-contractor.ts` lines 68-72) is repeated as literals in `coop-system.ts` (1393-1398) and `observe-views.ts` (5445-5450), while `workforce.ts` (1326-1344) trusts only `effectKind`.
- `CONTRACTOR_BOOKING_CANCELLATION_PCT` duplicates `CONTRACTOR_CANCELLATION_PCT` (`coop-system.ts` lines 722-723).
- `contractorSpec.startDay` is written (`hire-contractor.ts` line 661) but absent from `ScheduledItemState.contractorSpec` (`record-state.ts` lines 92-106); readers cast.
- `assertScheduledItems` (`invariants-extra.ts` lines 757-775) does not check `crewDays === max(1, ceil(acres/10))`, `amountCents === round(ratePerAcreCents*acres)` or `weekIndex === floor((startDay-1)/7)`.
- `contractorBookingWorkOrder` maps baling to `haul` (`coop-system.ts` lines 861-871) while the hire maps it to `bale_straw` (`hire-contractor.ts` lines 789-800).

**Fix.** Export one service catalog from `contractor-capacity.ts` (id, label, base rate, peak week, pool, enabling tool, recorded-only, operation) and delete the copies; add `startDay` to the spec type and validate the spec arithmetic in `assertScheduledItems`.

**Positive regression.** A drift test fails if any copy of a label/base rate/recorded-only set differs from the catalog.

**Negative regression.** A valid booking still passes the invariant; a booking whose `amountCents` does not equal rate x acres is rejected.

---

## BAL-14 - Low - `get_contractor_rate` cannot express `service`

**Evidence class:** source-verified.

**What is wrong.** The tool is registered and its handler reads `service`/`operation` and `weekIndex`, but its provider schema advertises neither.

**Evidence.** `src/farmbench/tools/registry/markets.ts` lines 297-353; `input-schema-fallbacks.json` `tools.get_contractor_rate` has `baseCents`, `remainingCapacityPct` but no `service`/`weekIndex`.

**Fix.** Add `service`, `operation` and `weekIndex` to the tool's fallback key set, or fold the tool into `get_contractor_market`.

**Positive regression.** `get_contractor_rate {service:'baling'}` returns the week-0 baling quote (1,400 c/acre at 100% remaining on a fresh seed).

**Negative regression.** An unknown service still returns `UNKNOWN_SERVICE`.

---

## BAL-15 - Low - Spec's 9-week scan is an 8-week surface

**Evidence class:** source-verified.

**What is wrong.** The entity specification describes a 9-week-ahead booking scan; the source exposes and scans eight weeks (current..current+7).

**Evidence.** `contractorMarketView(state, seed, 8)` and `get_contractor_market weekCount = 8` (`machinery.ts` lines 659 and 1958); horizon refusal `startWeek > currentWeek + 7` (`hire-contractor.ts` lines 503-537); pinned by `tests/contractor-quote.test.ts` lines 64-79.

**Fix.** Either extend the quote surface and horizon to nine weeks, or correct the specification/documentation to eight.

**Positive regression.** Booking at `currentWeek + 8` matches the documented behaviour.

**Negative regression.** `currentWeek + 9` is still refused with `CONTRACTOR_UNAVAILABLE`.

---

## BAL-16 - Low - Booked hire response omits `cashPosted`/settlement day

**Evidence class:** source-verified.

**What is wrong.** A booked hire moves no cash, but the response shows only the locked cost and penalty, and NAV already deducts the booking as a liability. A reader can mistake it for a paid cost.

**Evidence.** `hire-contractor.ts` lines 674-712; liability at `scoring.ts` lines 1565-1575; settlement at `coop-system.ts` lines 1414-1426.

**Fix.** Add `cashPosted: false`, `settlesOnDay: startDay`, `settlesYearIndex: dueYearIndex` and `navLiabilityCents: lockedCostCents` to the booked response.

**Positive regression.** The booked response states no cash moved and when it will.

**Negative regression.** The immediate response reports `cashPosted: true` and the posted cost.

---

## BAL-17 - Low - Two-argument cancellation helper is a 10x unit trap

**Evidence class:** source-verified.

**What is wrong.** `cancellationPenaltyCents(rateCents, crewDays)` prices 25% of rate x crew-days, whereas the locked cost is rate x acres and `crewDays` is roughly acres/10. A future caller passing the booking's crew-days would under-forfeit about tenfold. Only the cost-based wrapper is used today.

**Evidence.** `contractor-capacity.ts` lines 479-500; live callers all use `cancellationPenaltyFromCostCents` (`machinery.ts` line 2006, `coop-system.ts` line 746, `observe-alerts.ts` lines 2909/2934/2965, `observe-views.ts` line 5493).

**Fix.** Remove the `crewDays` parameter (take locked cost only) or rename the two-arg form to make its basis explicit.

**Positive regression.** `contractorBookingCancellationCents(lockedCost)` is exactly 25% of the locked cost.

**Negative regression.** No exported API can compute a penalty below 25% of the locked cost.
