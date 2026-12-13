# Findings and fixes - custom combine harvest

Every finding is **source-verified** unless stated. Severity follows the prompt rubric: Critical (core-loop blocker, corruption, crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift).

## CH-01 - High - Booked Night harvest loses combine and grain-handling parity

- **File/symbol:** `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` (`:831-849`); `src/farmbench/engine/labor-system.ts#contractorBookingEffectInput` (`:456-475`, call `:563-568`); `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` (`:595-660`); `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (`:511-534`, `:576-602`, `:798-846`, `:1329`).
- **Why:** the immediate path builds `{ kind: 'harvest_crop', contractorCombine: true, headerId, ...settings }` and passes `context.catalog.grainHandling` (`hire-contractor.ts:940-980`). The booked path builds only `{ kind: 'harvest_crop', cropId }` and passes `undefined` for grain handling. Without a handling profile `estimateHarvestMoisture` returns `null`, which zeroes moisture-coupled harvest loss and shatter (`crop-completion-harvest.ts:576-602`). Without `contractorCombine` and without a machine record for `CONTRACTOR`, `isCombine` is false, so rotor loss, cracked grain and dockage are zero (`:798-846`). The stored lot has `moisturePct: null` (`:1329`), so the wet clock and drying dock never engage. The booked path is systematically cleaner and cheaper to handle than an owned combine or an immediate hire of the same field on the same day.
- **Fix:** thread `grainHandling` into `ContractorBookingEffectInput` (and from `createLaborSystem` options), choose the published scoped header inside `contractorBookingFieldEffect`, and set `contractorCombine: true` plus the header/settings on the Night order before `applyCropWorkOrderCompletion`; reuse the effect-data construction from `hire-contractor.ts:911-950`.
- **Positive regression:** book `combine_harvest` on a mature corn field, let Night settle, and assert the lot's moisture, harvest loss, shatter, rotor loss and dockage equal the immediate-hire lot for the same field, crop and day.
- **Negative regression:** an owned-combine harvest and a cover-crop termination are unchanged; an immature stand still defers without charge.

## CH-02 - High - Immediate hires never persist crew-day drawdown

- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:701-712`, mutations `:1088-1153`); `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:354-431`); `#bookedCrewDaysForWeek` (`hire-contractor.ts:105-132`).
- **Why:** the immediate path calls `bookContractor` for a capacity check but stores no crew-day record. `bookedCrewDaysForWeek` counts only `kind === 'contractor_booking'` scheduled items, and the immediate path adds none (the appended order carries no crew-day quantity). Repeating an immediate hire in the same week therefore sees the same remaining capacity each time, so the physical pool cannot starve from the agent's own immediate use; only NPC booked share and future booked windows constrain it. This contradicts the capacity model's intent that crew-days are a physical pool drawn down by bookings (`lat.md/machinery-labor.md:81-87`).
- **Fix:** persist an immediate-use crew-day record (e.g., a same-day `contractor_booking` item marked consumed, or a per-week drawn-crew-days seam read by `bookedCrewDaysForWeek`) and remove it at settlement, so repeated immediate hires consume the same pool as booked ones.
- **Positive regression:** with 24 pool crew-days and no NPC demand, ten 30-acre immediate harvest hires (3 crew-days each) exhaust the pool by the eighth and the ninth returns `CONTRACTOR_UNAVAILABLE`.
- **Negative regression:** a single immediate hire still prices at the unchanged neutral quote; booked-window drawdown is unchanged.

## CH-03 - Low - Immediate harvest charges without harvesting when the crops catalog is absent

- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` (`:854-983` harvest branch, `:1088-1100` charge).
- **Why:** `crops = context?.catalog?.crops`; when it is `undefined` the harvest branch is skipped, `effectNote` stays `recorded`, and the handler still posts the expense and appends a completed order. A standard run always loads crops, so this is a defensive gap rather than a routine path.
- **Fix:** refuse with `ENABLING_TOOL_REQUIRED`/`PRECONDITION_FAILED` before cash when `crops` is missing, mirroring the plant/drill refusal.
- **Positive regression:** a dispatcher with no crops catalog returns a specific refusal and leaves cash unchanged.
- **Negative regression:** a normal catalog run still harvests and charges.

## CH-04 - Medium - Published next-week hint ignores the physical pool cap at trusted standing

- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` (`:238-264`), `#bookContractor` (`:385-395`), `#reputationAdjustedContractorCapacityPct` (`:499-514`); `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (`:483-505`).
- **Why:** `bookContractor` caps available crew-days at the physically free pool, but `nextWeekWithCapacityFor` and the market readout use only the reputation-adjusted percentage. At score 100 the factor is 1.2, so a week with 5 physical crew-days free is advertised as 6. A 6-crew-day booking then fails, contradicting the documented promise that `nextAvailableWeek` is a week a retry can book (`lat.md/machinery-labor.md:87`).
- **Fix:** apply `min(adjusted, physical)` inside `nextWeekWithCapacityFor` (or pass physical remaining) and derive `availableCrewDays`/`nextAvailableWeek` from the capped value in `contractorMarketView`.
- **Positive regression:** at scores 0, 50 and 100 the readout's available crew-days and next week always agree with what `hire_contractor` can book for the same request.
- **Negative regression:** at score 50 all published numbers are unchanged; NPC booked share and the rate curve are unchanged.

## CH-05 - Low - Documented 9-week scan is an 8-week horizon

- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:415-417`); `hire-contractor.ts` (`:495-530`); market `machinery.ts:459-509`.
- **Why:** the prompt and persona describe a 9-week-ahead scan; `bookContractor` builds 8 candidate quotes and the tool rejects `startWeek > currentWeek + 7`, and the market publishes 8 weeks. The code is self-consistent; the contract text is not.
- **Fix:** either extend the scan and publication to 9 weeks or correct the documented horizon to 8 weeks in the prompt/design text.
- **Positive regression:** a week exactly 9 ahead is either bookable or explicitly out of horizon in both the hint and the refusal.
- **Negative regression:** weeks 0-7 behave identically.

## CH-06 - Low - Standing indirectly moves the rate as well as capacity

- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts` (`:380-400`, `:440-453`, `:499-514`); `src/farmbench/tools/registry/machinery.ts` (`:474-499`).
- **Why:** the rate curve takes `booked = 1 - remaining/100` from the reputation-adjusted remaining percentage. A trusted farm therefore sees a lower booked share and pays a lower rate, not just more capacity. At score 100 versus 50 the difference is a few percent of rate; it is not a money mint but it is a double benefit.
- **Fix:** if the contract is capacity-only, price from the physically remaining percentage and use the adjusted value only for allocation.
- **Positive regression:** at scores 0/50/100 with identical physical capacity, the quoted rate is identical and only available crew-days differ.
- **Negative regression:** score-50 pricing is unchanged.

## CH-07 - Low - `header` alias outside the exported schema

- **File/symbol:** handler `hire-contractor.ts` (`:863-868`); schema source `src/farmbench/tools/input-schema-fallbacks.ts` (`CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` `:1388-1408`).
- **Why:** `header` is read as an alias but only `headerId`/`header_id` are admitted. An agent using `header` is rejected by schema validation before the handler can accept it.
- **Fix:** add `header` to the hire-contractor handler key list or drop the alias from the handler.
- **Positive regression:** `hire_contractor { header: 'header-12ft' }` validates and behaves like `headerId: 'header-12ft'`.
- **Negative regression:** `headerId` remains accepted.

## CH-08 - Medium - Unaffordable forfeiture escapes the 25% penalty

- **File/symbol:** `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` (`:582-640`, cash branch `:591-618`).
- **Why:** the penalty ledger is posted only when cash covers it; otherwise the booking is removed and -3 standing is applied with no cash charge and no receivable. `cancel_contractor_booking` refuses without cash (`machinery.ts:2015-2024`), so letting a booking lapse is strictly cheaper than cancelling it. This is a deliberate comment ("never posts a negative cash balance") but it weakens the advertised 25% term.
- **Fix:** record an unpaid forfeiture liability (or carry it into debt/receivables) so the penalty is collected later, or refuse the forfeiture settlement until cash exists, or document the forgiveness explicitly as a policy.
- **Positive regression:** a cash-poor cancellation/lapse still leaves the farm owing 25% (as a liability) and standing at -3.
- **Negative regression:** an affordable forfeiture posts exactly the same entry and standing as today.

## CH-09 - Low - `contractorSpec.startDay` undeclared

- **File/symbol:** write/read `hire-contractor.ts` (`:121`, `:647-656`); type `src/farmbench/engine/state/record-state.ts` (`:97-114`).
- **Why:** the persisted spec carries `startDay`, and `bookedCrewDaysForWeek` reads it, but the declared type does not include it, so consumers must cast.
- **Fix:** add `readonly startDay: number;` to `contractorSpec` and drop the cast.
- **Positive regression:** type-checking exposes a missing `startDay` on new bookings.
- **Negative regression:** legacy items fall back to `item.dueDay`, as today.

## CH-10 - Low - No persisted work order for a booked harvest

- **File/symbol:** `src/farmbench/engine/coop-system.ts` (`:1159-1166`, notice `:1263-1272`).
- **Why:** the booked harvest is applied to field/inventory but no work order is appended, so post-settlement evidence is a notice plus the deltas. The immediate path appends a completed order.
- **Fix:** append the completed order returned by `contractorBookingWorkOrder` to `next.workOrders` after settlement (without re-applying the completion).
- **Positive regression:** after a booked harvest, `state.workOrders` contains `WO-CONTRACTOR-<bookingId>` with the harvest effect, and no second harvest occurs.
- **Negative regression:** inventory and field state are byte-identical to today.

## CH-11 - Low - Forfeiture alert names `spray_field` for every service

- **File/symbol:** `src/farmbench/engine/observe-alerts.ts` (`:3803`).
- **Why:** `CONTRACTOR_BOOKING_FORFEITED: 'spray_field'` is service-agnostic; a combine, till or plant forfeiture points the agent at an irrelevant tool.
- **Fix:** map the code to a service-neutral `get_contractor_market`/`hire_contractor`, or resolve the tool from the notice's service.
- **Positive regression:** a forfeited combine booking surfaces `hire_contractor` (or the market tool).
- **Negative regression:** a forfeited spraying booking still surfaces `spray_field`.

## CH-12 - Low - Booking capacity and spraying quote read year 0 in later years

- **File/symbol:** `src/farmbench/engine/observe-views.ts` (`:4771-4782`, spraying quotes `:4823-4846`).
- **Why:** `contractorWeekQuote(seed, service, weekIndex)` omits `yearIndex`, so the seeded draw is year 0 forever. Harvest/drill/plant/till quotes pass the year correctly.
- **Fix:** pass `clock.yearIndex` everywhere a quote is built in observation.
- **Positive regression:** in year 2 the booking row and spraying quote equal `get_contractor_market`'s year-2 values.
- **Negative regression:** year-0 values are unchanged.
