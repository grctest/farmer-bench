# Findings and fixes - custom spraying

All findings are **source-verified**. Severity per the prompt rubric.

## SP-01 - High - Immediate contractor spray bypasses the `spray_field` hard gates

- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:984-1046`); `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:1329-1345`); compare `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (`:1790-2150`) and `src/farmbench/tools/registry/field-work.ts` (`:369-464`).
- **Why:** with `productId` and a positive rate, the immediate hire builds `WO-CONTRACTOR-SPRAY` and calls `applySprayWorkOrder`. It never calls `sprayLegalContextWithBuffer`, `checkStandardSprayBlocks`, `applySprayLabelChecks` or the drift/certification gates that the `spray_field` tool applies. The shared settlement still consumes inventory and writes REI/plant-back/efficacy, so the chemical effect is real, but an agent can apply a product whose label rate is exceeded, during an active PHI/REI/setback, without a certified applicator, and without the pollinator/strict checks. The tool description itself promises `spray_field` as the enabling tool whenever the immediate effect is not applied; the prompt's contract says immediate use is rejected. Only the productless case is rejected.
- **Fix:** always reject immediate spraying with `ENABLING_TOOL_REQUIRED` naming `spray_field` (the prompt contract), or route the immediate branch through `createSprayWorkOrder`'s legal/label checks before `applySprayWorkOrder` and require the same certification and drift gates.
- **Positive regression:** an immediate spraying hire without a booking returns `ENABLING_TOOL_REQUIRED` with `enablingTool: spray_field` and leaves inventory and field unchanged; a booked window plus a completed `spray_field` order still settles.
- **Negative regression:** a lawful `spray_field` application on a field with no active PHI/REI is unchanged.

## SP-02 - High - Immediate hires never persist crew-day drawdown

- **File/symbol:** `hire-contractor.ts` (`:701-712`, mutations `:1088-1153`); `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:354-431`); `hire-contractor.ts#bookedCrewDaysForWeek` (`:105-132`).
- **Why:** the capacity check is pure and no crew-day record is stored for immediate work, so repeated immediate hires in one week each see the same pool. Only NPC demand and future booked windows can starve the pool.
- **Fix:** persist an immediate-use drawdown (a consumed same-day booking item or a per-week drawn-crew-days seam read by `bookedCrewDaysForWeek`).
- **Positive regression:** with a 40-crew-day pool and no NPC demand, repeated immediate spray hires eventually return `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** one immediate hire at neutral capacity is priced exactly as today.

## SP-03 - Medium - Booked spray settles at the window's start day

- **File/symbol:** `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (`:967-980`, `:1189-1201`); booking writes `dueDay: startDay` and `endDay` (`hire-contractor.ts:412-429,633-665`).
- **Why:** the booking is due at `startDay`. At Night of that day, if no completed `spray_field` order is bound by id and field, the booking is forfeited (25% + -3). Unlike plant/drill, spraying gets no deferral, and unlike harvest, it is not excused for agronomic state. The written `[startDay, endDay]` window is therefore only usable if the application completed before the window opened, or if the item happens to be deferred for insufficient cash.
- **Fix:** defer a spray booking inside its written window (up to the existing three-deferral budget) and forfeit only after `endDay`, or settle at `endDay` rather than `startDay`.
- **Positive regression:** a spray completed on any day within `[startDay, endDay]` settles the booking; one never applied forfeits after `endDay`.
- **Negative regression:** a spray completed before `startDay` settles exactly as today.

## SP-04 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` (`:238-264`), `#bookContractor` (`:385-395`), `#reputationAdjustedContractorCapacityPct` (`:499-514`); `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (`:483-505`).
- **Why:** booking caps at physically free crew-days, but hints and `availableCrewDays` use the adjusted percentage only. At score 100 (factor 1.2) a week with 5 free crew-days is advertised as 6, and a 6-crew-day request fails.
- **Fix:** cap the hint/readout at physical remaining, as `bookContractor` does.
- **Positive regression:** readout and bookability agree at scores 0/50/100.
- **Negative regression:** score-50 numbers are unchanged.

## SP-05 - Medium - Unaffordable forfeiture escapes the cash penalty

- **File/symbol:** `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` (`:582-640`, `:591-618`).
- **Why:** the penalty entry is skipped when cash is short; the booking is still removed and -3 applied with no receivable. Cancelling explicitly is refused without cash (`machinery.ts:2015-2024`), so lapsing is cheaper than cancelling.
- **Fix:** carry the unpaid penalty as a liability/receivable, or refuse the forfeiture until cash exists, or document the forgiveness as explicit policy.
- **Positive regression:** a cash-poor lapse leaves a 25% liability and -3 standing.
- **Negative regression:** an affordable forfeiture is unchanged.

## SP-06 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530`; market `machinery.ts:459-509`.
- **Why:** eight quotes and a `currentWeek + 7` cap; the prompt says nine.
- **Fix:** extend to nine weeks or correct the contract text.
- **Positive regression:** the ninth week is either bookable or explicitly out of horizon everywhere.
- **Negative regression:** weeks 0-7 unchanged.

## SP-07 - Low - Standing indirectly lowers the rate

- **File/symbol:** `contractor-capacity.ts:380-400,440-453,499-514`; `machinery.ts:474-499`.
- **Why:** the rate curve consumes reputation-adjusted remaining capacity, so trust raises capacity and lowers the booked share used for pricing.
- **Fix:** price from physical remaining if capacity-only is the contract.
- **Positive regression:** at fixed physical capacity, 0/50/100 produces one rate and three capacities.
- **Negative regression:** score-50 pricing unchanged.

## SP-08 - Low - Observation quotes omit year index

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`, `:4827`).
- **Why:** `contractorWeekQuote` is called without `yearIndex`, so the seeded draw is year 0 in later years; the booking row also re-derives the week from `dueDay` instead of the persisted `weekIndex`.
- **Fix:** pass `clock.yearIndex` and use `item.weekIndex` for the row.
- **Positive regression:** year-2 observation equals `get_contractor_market` year-2 values.
- **Negative regression:** year-0 output unchanged.

## SP-09 - Low - `spray_field` accepts an unvalidated `bookingId`

- **File/symbol:** `src/farmbench/tools/registry-work-orders.ts` (`:2116-2118`); binding check `src/farmbench/engine/coop-system.ts:771-782`.
- **Why:** any string is written to `effectData.bookingId`; only Night checks that it names a spraying booking on the same field. A typo wastes the application and forfeits the booking later.
- **Fix:** validate at creation that the id names a `spraying` booking for the field (and optionally the window), as the planting gate does (`registry-work-order-planting.ts:191-283`).
- **Positive regression:** an unknown or mismatched id returns `UNKNOWN_BOOKING` before the order is created.
- **Negative regression:** a matching id behaves as today.

## SP-10 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** `hire-contractor.ts:121,647-656`; type `src/farmbench/engine/state/record-state.ts:97-114`.
- **Why:** persisted and read but not in the type.
- **Fix:** declare `readonly startDay: number`.
- **Positive regression:** type-checking catches missing start days.
- **Negative regression:** legacy fallback to `dueDay` is unchanged.
