# Findings and fixes - custom baling

All findings are **source-verified**.

## BA-01 - Medium - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the capacity check is pure and no crew-day record is stored for immediate work, so repeated immediate bale hires see the same weekly pool. Severity Medium because the service is recorded-only.
- **Fix:** persist an immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- **Positive regression:** repeated immediate bale hires in one week eventually return `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** one hire at neutral capacity is priced as today.

## BA-02 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `contractor-capacity.ts:238-264,385-395,499-514`; `src/farmbench/tools/registry/machinery.ts:483-505`.
- **Why:** booking caps at physically free crew-days, hints and `availableCrewDays` do not; at score 100 a 5-crew-day week is advertised as 6.
- **Fix:** cap hints/readout at physical remaining.
- **Positive regression:** readout agrees with bookability at 0/50/100.
- **Negative regression:** score-50 output unchanged.

## BA-03 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** no penalty entry is posted when cash is short, while the booking is removed and -3 applied; explicit cancellation is refused without cash (`machinery.ts:2015-2024`).
- **Fix:** carry the unpaid penalty as a liability, or block the forfeiture, or document forgiveness as policy.
- **Positive regression:** a cash-poor lapse still owes 25% and loses 3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## BA-04 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`.
- **Why:** eight quotes and a `currentWeek + 7` cap.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## BA-05 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`.
- **Why:** the rate curve consumes adjusted remaining capacity, so trust both raises capacity and lowers the rate.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** fixed physical capacity yields one rate at 0/50/100.
- **Negative regression:** score-50 pricing unchanged.

## BA-06 - Low - Recorded-only payload names `haul_load`, not `manage_forage`

- **File/symbol:** `hire-contractor.ts` (`:686`, `:1166-1168`); contrast `src/farmbench/engine/observe-alerts.ts:2711-2725`.
- **Why:** the generic recorded-only branch names `haul_load` for baling, but the baling alert correctly says to cure and bale via `manage_forage`.
- **Fix:** map baling to `manage_forage` (and hauling/trucking to the delivery tools) instead of one generic string.
- **Positive regression:** baling responses name `manage_forage`.
- **Negative regression:** hauling responses still name `haul_load`.

## BA-07 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but absent from the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` unchanged.

## BA-08 - Low - Compact observation omits baling quotes and year index

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`, `:4823-5010`).
- **Why:** the compact slice covers five services only, and booking capacity is a year-0 quote. The forfeiture alert also names `spray_field` (`observe-alerts.ts:3803`).
- **Fix:** publish all nine services with `clock.yearIndex`, and map forfeiture to a service-neutral tool.
- **Positive regression:** baling's eight-week quote appears and equals the market tool; a baling forfeiture points at `manage_forage`/market, not `spray_field`.
- **Negative regression:** the five existing slices are unchanged.

## BA-09 - Low - Settlement notice lists delivery/sale tools for a recorded-only bale

- **File/symbol:** `src/farmbench/engine/coop-system.ts` (`:1271`).
- **Why:** the recorded-only branch always says "deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot", which is wrong for baling (the next step is curing/baling via `manage_forage`).
- **Fix:** choose the message by service.
- **Positive regression:** a settled baling booking says `manage_forage`.
- **Negative regression:** a settled hauling booking still names the delivery tools.
