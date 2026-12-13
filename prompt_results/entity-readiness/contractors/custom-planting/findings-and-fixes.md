# Findings and fixes - custom planting

All findings are **source-verified**.

## PL-01 - High - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, `:1088-1153`); `contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the immediate branch is unreachable for `plant`/`drill` (they are rejected), but the code still computes `bookContractor` for any other service and never persists a crew-day record. For planting the practical impact is on the shared pool used by booked windows and other services: an immediate hire of another service does not consume capacity that a later booked plant window would see. The shared defect is recorded here because the planting pool is the same model.
- **Fix:** persist an immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- **Positive regression:** an immediate hire of any service reduces the crew-days a subsequent plant booking in the same week can reserve.
- **Negative regression:** a single immediate hire at neutral capacity is priced as today.

## PL-02 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `contractor-capacity.ts:238-264,385-395,499-514`; `src/farmbench/tools/registry/machinery.ts:483-505`.
- **Why:** book caps at physical free crew-days; hints and `availableCrewDays` use the adjusted percentage only.
- **Fix:** cap hints/readout at physical remaining.
- **Positive regression:** readout agrees with bookability at 0/50/100.
- **Negative regression:** score-50 output unchanged.

## PL-03 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** no penalty entry when cash is short, while the booking is removed and -3 applied; explicit cancellation is refused without cash.
- **Fix:** carry the unpaid penalty as a liability, block the forfeiture, or document forgiveness as policy.
- **Positive regression:** a cash-poor lapse still owes 25% and loses 3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## PL-04 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`.
- **Why:** eight quotes and a `currentWeek + 7` cap.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## PL-05 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`.
- **Why:** the rate curve consumes adjusted remaining capacity.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** fixed physical capacity yields one rate at 0/50/100.
- **Negative regression:** score-50 pricing unchanged.

## PL-06 - Low - Observation booking capacity omits the year index

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`).
- **Why:** the quote is built without `yearIndex`, so the seeded draw is year 0 forever.
- **Fix:** pass `clock.yearIndex`.
- **Positive regression:** year-2 observation equals the market tool.
- **Negative regression:** year-0 output unchanged.

## PL-07 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but absent from the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` unchanged.

## PL-08 - Low - `zoneStandPlanterParity` has no caller

- **File/symbol:** `src/farmbench/engine/crop-zones.ts:594-616` (no reference in `src/` or `tests/`).
- **Why:** it is described as an exported planting-gate authority, but nothing calls it. The zone plant path writes the stand from the same inputs, so parity holds by construction today; the gate is dead code that cannot catch a future divergence.
- **Fix:** call it in the zone-plant commit path before writing the stand (refuse on mismatch), or remove it and stop advertising it as a gate.
- **Positive regression:** a zone plant whose stand population/depth/downforce differs from the plan is refused with a specific code.
- **Negative regression:** a matching zone plant is unchanged.

## PL-09 - Low - Booked window settles at `dueDay`

- **File/symbol:** `src/farmbench/engine/coop-system.ts:974-980,1202-1208`; `hire-contractor.ts:412-429`.
- **Why:** the booking is due at the window start and gets only three deferrals; an application completed later in the written `[startDay, endDay]` window can be too late.
- **Fix:** defer within the written window and forfeit only after `endDay`.
- **Positive regression:** a plant on any day of the window settles the booking.
- **Negative regression:** a plant before `startDay` settles as today.

## PL-10 - Low - `plant_field` `bookingId` is validated but `spray_field` is not (cross-service note)

- **File/symbol:** `src/farmbench/tools/registry-work-order-planting.ts:191-283` versus `src/farmbench/tools/registry-work-orders.ts:2116-2118`.
- **Why:** the plant gate is the good pattern; the spray path writes any id. Recorded here so the difference is not mistaken for parity between enabling tools.
- **Fix:** apply the planting gate pattern to spray.
- **Positive regression:** an unknown spray booking id is refused at creation.
- **Negative regression:** a matching spray booking id behaves as today.
