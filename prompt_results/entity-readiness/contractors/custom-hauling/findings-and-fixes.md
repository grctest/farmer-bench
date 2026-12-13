# Findings and fixes - custom hauling

All findings are **source-verified**.

## HU-01 - Medium - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the immediate booking check is pure; no crew-day record is stored, so repeated immediate hires see the same pool. Severity is Medium here because hauling is recorded-only and no field effect depends on it, but the crew-day pool is the entire product.
- **Fix:** persist an immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- **Positive regression:** with 60 pool crew-days and no NPC demand, repeated immediate haul hires eventually return `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** one hire at neutral capacity is priced as today.

## HU-02 - Medium - Immediate recorded-only payload claims a hauled lot and bushels

- **File/symbol:** `hire-contractor.ts` (`:788-832` validation, `:1169-1177` response); `coop-system.ts#contractorBookingFieldEffect` (`:812-830`).
- **Why:** no inventory is written on the path, yet the response contains `hauledLotId`, `hauledBushels`, `dest` and `distanceKmBasis` next to `recordedOnly: true`. An agent reading the payload can believe the lot was delivered. The persisted order also carries operation `haul` with no effect data.
- **Fix:** rename the fields to a recorded basis (e.g., `recordedLotId`, `recordedBushels`) or omit them, and state in the response that grain did not move and `haul_load`/`schedule_delivery` is required.
- **Positive regression:** the response contains no field named `hauled*`, and the named lot's quantity is unchanged after the call.
- **Negative regression:** a real `haul_load` delivery still reports the moved lot and bushels.

## HU-03 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `contractor-capacity.ts:238-264,385-395,499-514`; `src/farmbench/tools/registry/machinery.ts:483-505`.
- **Why:** book caps at physical free crew-days; hints and `availableCrewDays` use the adjusted percentage only. At score 100 a 5-crew-day week is advertised as 6.
- **Fix:** cap hints/readout at physical remaining.
- **Positive regression:** readout agrees with bookability at scores 0/50/100.
- **Negative regression:** score-50 output unchanged.

## HU-04 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** when cash is short the penalty ledger is skipped while the booking is removed and -3 applied; lapsing is cheaper than the explicit cancellation, which is refused without cash (`machinery.ts:2015-2024`).
- **Fix:** carry the unpaid penalty as a liability, block the forfeiture until cash exists, or document forgiveness as policy.
- **Positive regression:** a cash-poor lapse still owes 25% and loses 3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## HU-05 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`.
- **Why:** eight quotes and a `currentWeek + 7` cap.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## HU-06 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`.
- **Why:** the rate curve consumes adjusted remaining capacity.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** fixed physical capacity yields one rate at 0/50/100.
- **Negative regression:** score-50 pricing unchanged.

## HU-07 - Low - Observation booking capacity omits the year index

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`).
- **Why:** quote built without `yearIndex`, so the seeded draw is year 0 forever.
- **Fix:** pass `clock.yearIndex`.
- **Positive regression:** year-2 observation equals the market tool.
- **Negative regression:** year-0 output unchanged.

## HU-08 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but absent from the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` unchanged.

## HU-09 - Low - Compact observation publishes no hauling quote

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4823-5010`); `src/farmbench/tools/registry/machinery.ts:459-509`.
- **Why:** the compact slice covers spraying, combine, drill, plant and till only; hauling, trucking, tiling and baling are only in `get_contractor_market`. An agent that never calls the market tool cannot see hauling's booked share in its prompt.
- **Fix:** publish all nine services in the compact slice (or state explicitly that the market tool is required for the other four).
- **Positive regression:** hauling's eight-week quote appears in the observation.
- **Negative regression:** the five existing slices are unchanged.
