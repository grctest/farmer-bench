# Findings and fixes - custom drilling (`drill`)

Counts: Critical 0 - High 2 - Medium 5 - Low 5.
All findings are **source-verified** against the current tree; none are runtime-probed.
Runtime behaviour is **not re-probed** (source-only audit; no dispatcher probe authorised).

---

## DRL-01 (High) - A drill booking does not substitute for an owned drill or operator

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (269-302); `src/farmbench/tools/registry-work-order-planting.ts:1599-1601`; `src/farmbench/engine/scheduler/index.ts:1355-1382`.
- **Why:** `plant_field` activates its order with `{ requireRunnable: true }` and binds only owned machines and employed/owner operators. No code path reads `contractor_booking` during activation. A farm without a machine gets `NO_CAPABLE_EQUIPMENT`; with machines but no free slot it queues, and the scheduler still demands a machine+operator. Meanwhile `hire_contractor` charges crew-days for the booking. The advertised "hire a drilling contractor" therefore does not provide the crew that does the drilling, and the farm's own operator is bound while the crew-day charge is also paid (double labour).
- **Fix:** in `activateOperationWorkOrder`/`bindRunnableCropWorkOrder`, accept a valid, in-window `drill`/`plant` `contractor_booking` as the machine/crew resource (or create a dedicated contractor-run plant order), and consume that booking when the order is created. Keep the owned-equipment path as an alternative.
- **Positive regression:** a farm with a valid drill booking and no planter can create and complete the plant order, the stand is established, and Night settles the booking once.
- **Negative regression:** without a booking the same farm still gets `NO_CAPABLE_EQUIPMENT`, and a booking for another field/window is not accepted.

## DRL-02 (High) - Cancelling after the drilling completed costs only 25% and keeps the stand

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/machinery.ts:1990-2044` (`cancel_contractor_booking`); `src/farmbench/engine/coop-system.ts#boundPlantApplication` (792-806), `settleBookingForfeiture` (582-640).
- **Why:** the stand is created by the completed `plant_field` order, while the full locked cost is posted only when Night settles the booking. `cancel_contractor_booking` has no guard on a completed bound plant order: the agent can plant on the due day and cancel before Night, paying the 25% penalty (-3 standing) instead of the locked cost. The same result follows when settlement is skipped for cash/window reasons (DRL-03).
- **Fix:** refuse cancellation (`PRECONDITION_FAILED`) when a completed `plant_crop`/`spray_field` order references the booking, or settle the full locked cost before removing the booking. Treat a used booking as a payable obligation, not a cancellable reservation.
- **Positive regression:** after the bound plant order completes, cancel is refused (or charges 100%); before any bound work, cancel still charges 25% and -3.
- **Negative regression:** an unused booking can still be cancelled in the ordinary 25% path, and no stand or crew-days are minted.

## DRL-03 (Medium) - A used booking can be forfeited at 25% when Night cannot settle it

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/coop-system.ts:987-1040` (stale/window/cash paths), `:924-960` (`deferAwaitingEnablement`), `:1168-1189` (bound check).
- **Why:** `settleDueContractorBookings` calls `settleBookingForfeiture` for stale bookings (>7 days), missed written windows, and untrafficable cases; the cash-shortfall branch stops settling after three deferrals and the stale path then forfeits. If the plant order completed but the booking was not settled, the delivered service is charged 25% instead of the locked cost.
- **Fix:** distinguish "unused" from "delivered": when a completed bound application exists, post the full locked cost (or carry the liability) rather than the 25% forfeiture; keep 25% only for unused bookings.
- **Positive regression:** a completed plant with insufficient cash leaves an owed full-cost liability and -0 standing, not a 25% write-off.
- **Negative regression:** an unused expired booking still forfeits 25% and -3 once.

## DRL-04 (Medium) - A cancelled or failed plant order permanently burns the booking id

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry-work-order-planting.ts:233-247` (`BOOKING_ALREADY_USED`).
- **Why:** the check matches any plant order carrying the booking id, including `cancelled` and `failed` orders. After a failed drilling the agent cannot retry with the same booking; the booking later forfeits 25%.
- **Fix:** count only live/completed orders (exclude `cancelled`/`failed`), or clear the id from the order on cancellation.
- **Positive regression:** a failed plant order allows a second plant attempt inside the booking window.
- **Negative regression:** a completed plant order still blocks a second use, and the booking still settles once.

## DRL-05 (Medium) - The three-deferral budget can forfeit a booking whose plant is still in progress

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/coop-system.ts#deferAwaitingEnablement` (924-960).
- **Why:** the booking is due on `startDay`, but the enabling order may still be queued or completing (scheduler takes days). After three nightly defers the booking forfeits, although the written window (`endDay`, default `startDay + 7`) has not expired.
- **Fix:** defer up to the written `endDay` (or pause the deferral counter while a live plant order references the booking) before forfeiting.
- **Positive regression:** an in-progress plant order completes inside the written window and the booking settles.
- **Negative regression:** a booking with no plant order still forfeits at the same bound.

## DRL-06 (Medium) - A smaller acres request is silently charged as the whole field

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts:347-364,600-605`.
- **Why:** `requestedAcres` is validated and capped at the field area, but the tool then uses `field.acres` for crew-days and locked cost, and does not echo the overridden request in `ignoredArgs`. An agent asking for 10 of 100 acres pays for 100 without being told.
- **Fix:** either honour the requested acres (with zone support) or return `ignoredArgs.acres` / a `wholeFieldOnly` reason whenever the request differs from the field area.
- **Positive regression:** a request for fewer acres either charges those acres or discloses the full-field charge.
- **Negative regression:** a request above the field area still returns `CAPACITY_EXCEEDED`.

## DRL-07 (Medium) - Drill refusals and forfeitures surface `spray_field` as the next tool

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/observe-alerts.ts:3799-3815` (`NOTICE_TOOL_BY_CODE`), `:3954-3972` (`noticeEnablingTool`).
- **Why:** the refusal/forfeit notices carry no per-notice `enablingTool`, so the shared code map supplies `ENABLING_TOOL_REQUIRED -> spray_field` and `CONTRACTOR_BOOKING_FORFEITED -> spray_field`. For `drill`/`plant` the correct next tool is `plant_field` (the message text says so, but the structured field does not).
- **Fix:** attach `enablingTool: 'plant_field'` to the drill/plant refusal and forfeiture notices (or make the mapping service-aware).
- **Positive regression:** a drill refusal exposes `enablingTool: plant_field`.
- **Negative regression:** a spray refusal still exposes `spray_field`.

## DRL-08 (Low) - The booking horizon is eight weeks, not nine; 0% capacity is a result code, not a thrown `RangeError`

- **Evidence:** source-verified.
- **Location:** `hire-contractor.ts:495-520`; `contractor-capacity.ts:354-452`; `commercial-helpers.ts:20-22`.
- **Why:** the prompt/RULES describe a nine-week scan and a `RangeError CONTRACTOR_UNAVAILABLE`; the tool scans `currentWeek..currentWeek+7` and returns code `CONTRACTOR_UNAVAILABLE`. `contractorRate` does throw a `RangeError` at <=0, but the booking path never calls it there.
- **Fix:** correct the documentation, or extend the scan to nine weeks if that was intended.
- **Positive regression:** docs match `currentWeek + 7`, or the scan covers nine weeks consistently in hire, market view and hint.
- **Negative regression:** a booking beyond the horizon still returns `CONTRACTOR_UNAVAILABLE` with a valid hint.

## DRL-09 (Low) - `get_shared_market` per-service capacity omits `drill` and `baling`

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:156-165` (`PUBLISHED_CONTRACTOR_SERVICES`); `foundation.ts:895-990`.
- **Why:** the summary array lists seven services while `CONTRACTOR_SERVICE_IDS` has nine. `drill` appears only when selected in the detailed `contractor` block (the default), so a summary reader cannot compare drill to the others.
- **Fix:** derive the list from `CONTRACTOR_SERVICE_IDS`.
- **Positive regression:** `contractorCapacity` includes drill and baling rows.
- **Negative regression:** the detailed block is unchanged.

## DRL-10 (Low) - Booked crew-day attribution differs between market views and the booking check

- **Evidence:** source-verified.
- **Location:** `hire-contractor.ts:96-130` (`bookedCrewDaysForWeek`, splits by spec week range); `src/farmbench/engine/observe-views.ts:4750-4795` (per `dueDay`/`weekIndex`); `src/farmbench/tools/registry/foundation.ts:928-960` (per `weekIndex`).
- **Why:** a default booking spans up to two weeks. The capacity check splits its crew-days across both weeks, while the shared-market summary attributes all of them to the start week. Displayed booked share can disagree with the share used for the next booking.
- **Fix:** one booking-week attribution helper used by all three views.
- **Positive regression:** all views report the same booked crew-days for a two-week booking.
- **Negative regression:** capacity checks still count the farm's own prior bookings.

## DRL-11 (Low) - Duplicate contractor service/label tables

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/contractor-capacity.ts:32-58` vs `src/farmbench/tools/registry/machinery.ts:413-438`.
- **Why:** the service id list and the display labels are defined twice; a new service could be added to one and not the other.
- **Fix:** import the engine table in the registry.
- **Positive regression:** one table drives both.
- **Negative regression:** no service disappears from the market view.

## DRL-12 (Low) - Standing also lowers the quoted price, not only the allocable capacity

- **Evidence:** source-verified.
- **Location:** `contractor-capacity.ts:311-352,499-522`; `hire-contractor.ts:143-152`.
- **Why:** the reputation factor is applied to the remaining pct before the rate curve, so a trusted farm pays less per acre as well as being allocated more. The documented intent is queue priority/allocation.
- **Fix:** price from the physical remaining share and use the adjusted share only for allocation, or document the price effect deliberately.
- **Positive regression:** the quote is unchanged across standing while allocation changes.
- **Negative regression:** allocation still caps at the physical free crew-days.

---

## Shared notes

- PL-N1 from the prior run (booking id validated by `plant_field`) is confirmed resolved: `registry-work-order-planting.ts:196-283`.
- The capacity-hint mismatch at standing > 50 (published availability above bookable capacity) is recorded canonically as NEW-02 in `custom-combine-harvest`; it applies here and is not duplicated.
