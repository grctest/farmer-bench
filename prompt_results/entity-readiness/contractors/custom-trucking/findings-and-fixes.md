# Findings and fixes - custom trucking

All findings are **source-verified**.

## TR-01 - Medium - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the capacity check is pure and no crew-day record is stored, so repeated immediate trucking hires see the same pool. Medium because the service is recorded-only.
- **Fix:** persist an immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- **Positive regression:** repeated immediate trucking hires in one week eventually return `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** one hire at neutral capacity is priced as today.

## TR-02 - Medium - Immediate recorded-only payload claims a hauled lot and bushels

- **File/symbol:** `hire-contractor.ts` (`:788-832`, `:1169-1177`); `coop-system.ts#contractorBookingFieldEffect` (`:812-830`).
- **Why:** no inventory is written, yet the response contains `hauledLotId`, `hauledBushels`, `dest` and `distanceKmBasis` next to `recordedOnly: true`. The persisted order is a complete `haul` with no effect data. This is the same defect as the hauling service's `HU-02`; the two services share the branch.
- **Fix:** rename to a recorded basis or omit; state that grain did not move and that `haul_load`/`schedule_delivery` is required.
- **Positive regression:** no `hauled*` field appears, and the lot quantity is unchanged.
- **Negative regression:** a real `haul_load` delivery still reports the moved lot and bushels.

## TR-03 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `contractor-capacity.ts:238-264,385-395,499-514`; `src/farmbench/tools/registry/machinery.ts:483-505`.
- **Why:** book caps at physical free crew-days; hints and `availableCrewDays` use the adjusted percentage only.
- **Fix:** cap hints/readout at physical remaining.
- **Positive regression:** readout agrees with bookability at 0/50/100.
- **Negative regression:** score-50 output unchanged.

## TR-04 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** no penalty entry when cash is short, while the booking is removed and -3 applied; explicit cancellation is refused without cash.
- **Fix:** carry the unpaid penalty as a liability, block the forfeiture, or document forgiveness as policy.
- **Positive regression:** a cash-poor lapse still owes 25% and loses 3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## TR-05 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`.
- **Why:** eight quotes and a `currentWeek + 7` cap.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## TR-06 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`.
- **Why:** the rate curve consumes adjusted remaining capacity.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** fixed physical capacity yields one rate at 0/50/100.
- **Negative regression:** score-50 pricing unchanged.

## TR-07 - Low - Observation omits trucking quotes and year index

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`, `:4823-5010`); forfeiture alert `observe-alerts.ts:3803`.
- **Why:** the compact slice covers five services only and the booking row uses a year-0 quote; the forfeiture alert names `spray_field`.
- **Fix:** publish all nine services with `clock.yearIndex`; map forfeiture to a service-neutral tool.
- **Positive regression:** trucking's quote appears and equals the market tool; a trucking forfeiture points at the market/delivery tool.
- **Negative regression:** the five existing slices are unchanged.

## TR-08 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but absent from the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` unchanged.
