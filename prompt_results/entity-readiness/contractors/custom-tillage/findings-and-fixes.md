# Findings and fixes - custom tillage

All findings are **source-verified** unless stated.

## TL-01 - High - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the capacity check is pure and no crew-day record is stored for immediate work, so repeated immediate till passes in the spring peak see the same pool. Severity High because the pass has a real field effect.
- **Fix:** persist an immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- **Positive regression:** repeated immediate till hires in one week eventually return `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** one hire at neutral capacity is priced as today.

## TL-02 - Medium - Hired till runs without `till_soil` effect data

- **File/symbol:** `hire-contractor.ts` (`:1060-1087`); `src/farmbench/engine/coop-system.ts` (`:869-880`); `src/farmbench/engine/crop-operations.ts` (`:1822-1902`); contrast `src/farmbench/tools/registry-work-orders.ts:531-575`.
- **Why:** the direct till work-order path builds a `till_soil` effect with depth/passes, so `tillPassQuality`, `seedbedQuality` and the `seedbedPrepared` stamp apply. Both hire paths create orders without `effectData`, so depth 10/passes 1 default, `seedbedQuality` is 0 and no prepared-seedbed stamp is written even after a paid pass. The field does change (residue/compaction), but the seedbed-readiness part of the advertised operation is absent.
- **Fix:** carry a `till_soil` effect (depth/passes, or the published defaults explicitly) on both synthetic till orders, or route them through the same till order builder.
- **Positive regression:** after a hired till, `seedbedPrepared`/`seedbedQuality` match a direct till order with the same depth and passes.
- **Negative regression:** residue and compaction deltas on a default pass are unchanged.

## TL-03 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `contractor-capacity.ts:238-264,385-395,499-514`; `src/farmbench/tools/registry/machinery.ts:483-505`.
- **Why:** book caps at physical free crew-days; hints and `availableCrewDays` use the adjusted percentage only.
- **Fix:** cap hints/readout at physical remaining.
- **Positive regression:** readout agrees with bookability at 0/50/100.
- **Negative regression:** score-50 output unchanged.

## TL-04 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** no penalty entry when cash is short, while the booking is removed and -3 applied; explicit cancellation is refused without cash.
- **Fix:** carry the unpaid penalty as a liability, block the forfeiture, or document forgiveness as policy.
- **Positive regression:** a cash-poor lapse still owes 25% and loses 3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## TL-05 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`.
- **Why:** eight quotes and a `currentWeek + 7` cap.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## TL-06 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`.
- **Why:** the rate curve consumes adjusted remaining capacity.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** fixed physical capacity yields one rate at 0/50/100.
- **Negative regression:** score-50 pricing unchanged.

## TL-07 - Low - Observation booking capacity omits the year index

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`).
- **Why:** the quote is built without `yearIndex`, so the seeded draw is year 0 forever.
- **Fix:** pass `clock.yearIndex`.
- **Positive regression:** year-2 observation equals the market tool.
- **Negative regression:** year-0 output unchanged.

## TL-08 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but absent from the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` unchanged.

## TL-09 - Low - Peak-week documentation drift for till

- **File/symbol:** `lat.md/machinery-labor.md:85` versus `src/farmbench/engine/contractor-capacity.ts:73-83`.
- **Why:** the doc groups "6 for till/plant/drill"; the source owns 5 for till, 6 for plant and drill.
- **Fix:** correct the documentation to 5 for till.
- **Positive regression:** the documented peak equals `PEAK_WEEK.till`.
- **Negative regression:** the seeded share is unchanged.

## TL-10 - Low - A till settlement fault surfaces a `plant_field` notice

- **File/symbol:** `src/farmbench/engine/coop-system.ts` (`:1209-1220`) -> `deferAwaitingEnablement` (`:924-964`); alert map `src/farmbench/engine/observe-alerts.ts:3804`.
- **Why:** the catch path is generic and says the booking "awaits plant_field", which is wrong for till (and for any non-plant service).
- **Fix:** choose the message/enabling tool by service, or use a neutral `hire_contractor` notice.
- **Positive regression:** a till settlement fault names `hire_contractor`/`advance_one_day`, not `plant_field`.
- **Negative regression:** a plant booking still names `plant_field`.
