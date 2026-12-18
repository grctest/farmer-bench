# Findings and fixes - `combine_harvest`

Fixed audit parameters: seed `farmbench`, ruleset `realism_v1` (zones/grid enabled; zones-disabled used only as a counterfactual), opening `buildStartingState(catalog)` at `standard`, horizon 365 days. All findings are **source-verified** unless marked. Runtime was not re-probed.

Counts: **Critical 2 · High 8 · Medium 14 · Low 8 = 32.**

---

## Critical

### CCH-C1 - The contractor harvest is blind to zoned crop stands, so the default farm can never use it

- **Evidence:** Zoned planting always runs when `field.zones.length > 0` (`src/farmbench/tools/registry-work-order-planting.ts:826-839`), and zone planting writes stands only to `field.zones[].cropStand` (`src/farmbench/engine/crop-zone-commit.ts:980-990`). The opening field always carries two zones (`src/farmbench/engine/scenario.ts:731-750`, `SPATIAL_DEFAULTS.zonesEnabled = true` in `src/farmbench/engine/run-config.ts:82-86`). Both the immediate harvest gate (`src/farmbench/tools/registry/machinery/hire-contractor.ts:846-860`) and the Night harvest check (`src/farmbench/engine/coop-system.ts:1001-1004`, `:1311-1328`) read only `field.cropStand`. The existing entity test masks this by manually injecting `field.cropStand` onto a zoned field (`tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts:76-84`).
- **Consequence:** `hire_contractor combine_harvest` returns `CROP_NOT_MATURE` (with a misleading `advance_one_day` hint) on every tool-planted crop; a booked window defers nightly and then forfeits 25% plus 3 standing.
- **Fix:** In `hireContractorToolEntry.invoke` and `settleDueContractorBookings`, resolve the harvest target through zone stands (e.g., a helper `harvestTargetsForField(field)` returning whole-field or per-zone stands) and settle mature zones through the same `applyZoneDECommit` path the scheduler uses (`src/farmbench/engine/scheduler/index.ts:1147-1160`). Until that is implemented, refuse honestly at booking with a specific code (`ZONED_HARVEST_USE_HARVEST_FIELD`) and `enablingTool: harvest_field`, and never defer/forfeit a zoned booking.
- **Positive regression:** A zoned field with two mature zone stands, booked for combine_harvest, harvests both zones, posts one locked cost, clears the zone stands, and mints one lot per zone.
- **Negative regression:** A zoned field with one mature and one vegetative zone does not harvest the vegetative zone, does not charge for it, and reports the blocked zone with its enabling tool.

### CCH-C2 - A booked harvest of a perennial stand cuts the crop, skips the locked cost, and then forfeits

- **Evidence:** Perennial harvest keeps the stand with a reset stage (`src/farmbench/engine/crop-completion-harvest.ts:429-451`). After the effect, Night treats any remaining `cropStand` as "not harvestable" and defers without posting the cost (`src/farmbench/engine/coop-system.ts:1330-1358`). The 25% forfeiture follows at the window/deferral bound (`:1160-1215`).
- **Consequence:** A contractor alfalfa (or other perennial) harvest mints the grain lot for a 25% fee instead of 100%, with a guaranteed -3 standing if the stand does not re-mature inside the window.
- **Fix:** In `settleDueContractorBookings`, decide success from the settlement that actually happened (e.g., whether a lot was minted or inventory grew), not from `cropStand !== undefined`; treat a perennial stand's reset as success and charge the locked cost. Alternatively have `contractorBookingFieldEffect` return `{state, applied}` and branch on `applied`.
- **Positive regression:** A mature perennial stand booked with combine_harvest mints a lot, posts the full locked cost once, removes the booking, and applies +2.
- **Negative regression:** A booking whose harvest threw or was refused stays deferred with no charge and no lot.

---

## High

### CCH-H1 - Immediate hires do not draw down the crew-day pool

- **Evidence:** Capacity is computed from `scheduled[]` bookings only (`src/farmbench/tools/registry/machinery/hire-contractor.ts:113-140`); the immediate branch never appends a scheduled item (`:714-1316`).
- **Consequence:** Repeated immediate hires in one week each see the full pool, so the "physical pool" bound applies only to pre-booked work.
- **Fix:** Persist a consumed draw for immediate work (e.g., a settled `contractor_booking` record, or include completed `WO-CONTRACTOR-*` orders with a week stamp in `bookedCrewDaysForWeek`).
- **Positive regression:** Three 100-acre immediate harvests in one week consume 10 crew-days each and the fourth is refused when the pool is exhausted.
- **Negative regression:** A single immediate hire still leaves the remaining pool reduced by exactly its crew-days for the rest of the week and restored in the next week.

### CCH-H2 - A multi-week booking window is capacity-checked only in its first week

- **Evidence:** One `bookContractor` call at `startWeek` (`hire-contractor.ts:546-557`) while the reserved crew-days are split across every week of `startDay..endDay` (`:131-138`).
- **Consequence:** A window spanning two or three weeks can overbook later weeks; the locked rate is also derived from the first week only.
- **Fix:** Validate capacity for every week the window touches (loop over `firstWeek..lastWeek` with the per-week crew-day share) and price from the worst (or per-week) quote before persisting the booking.
- **Positive regression:** A window crossing a saturated second week is refused with `CONTRACTOR_UNAVAILABLE` and the blocking week.
- **Negative regression:** A window entirely in one plentiful week books unchanged.

### CCH-H3 - Night-settled harvest omits the grain-handling catalog, so booked and immediate harvests diverge

- **Evidence:** `contractorBookingFieldEffect` calls `applyCropWorkOrderCompletion(state, order, input.crops, clock, undefined, seed)` (`src/farmbench/engine/coop-system.ts:1012-1019`), while the immediate hire passes `context?.catalog?.grainHandling` (`hire-contractor.ts:985-992`). `createLaborSystem`/`LaborSystemOptions` carry only `crops` (`src/farmbench/engine/labor-system.ts:561-565`; `src/farmbench/engine/systems.ts:193-195`).
- **Consequence:** Handling class, wet-holding clock, safe-storage moisture and crop-specific drydown/moisture differ between an immediate hire and the same booking settled at Night, changing grade and dockage.
- **Fix:** Add `grainHandling` to `LaborSystemOptions`, thread it from `createStandardSystems`, extend `ContractorBookingEffectInput`, and pass it into `applyCropWorkOrderCompletion`.
- **Positive regression:** The same field/stand harvested immediately and via a booking yields the same moisture, grade, wet clock and quantity.
- **Negative regression:** A dry grain stand still stamps no wet-holding clock in either path.

### CCH-H4 - Next-year booking windows are priced against this year's pool accounting

- **Evidence:** `bookingYearIndex` may be `clock.yearIndex + 1` (`hire-contractor.ts:496-500`) while `bookedCrewDaysForWeek` filters `dueYearIndex === state.clock.yearIndex` (`:118-124`).
- **Consequence:** Existing next-year bookings are invisible (overbooking) and this year's bookings wrongly suppress next year's window.
- **Fix:** Pass the target `yearIndex` into `bookedCrewDaysForWeek` and compare against it.
- **Positive regression:** A next-year booking sees only next-year bookings as consumed capacity and is refused when that pool is full.
- **Negative regression:** A this-year booking is unaffected by a next-year booking (already tested by the entity suite).

### CCH-H5 - Standing is applied to price as well as to capacity

- **Evidence:** `bookContractor` prices from `contractorAdjustedRemainingPct`, which multiplies the remaining percentage by `contractorAllocationFactor` (`src/farmbench/engine/contractor-capacity.ts:389-405`, `:445-457`, `:535-547`), even though capacity is separately capped by `contractorAvailableCrewDays` (`:464-477`). The documented contract is "priority/allocation signal" and "standing changes queue priority, never headcount" (`lat.md/machinery-labor.md:87`; prompt stage 5).
- **Consequence:** Trusted farms pay less per acre for identical physical scarcity (and low-standing farms more), on top of getting more allocatable days.
- **Fix:** Price from the physical free percentage (`contractorRemainingCapacityPct(quote.poolCrewDays, quote.bookedCrewDays + ownBooked)`) and use the standing-adjusted figure only for the bookable-day gate/display.
- **Positive regression:** At the same physical remaining percentage, scores 0/50/100 charge the same per-acre rate while bookable crew-days still differ 0.8/1.0/1.2 (capped).
- **Negative regression:** Trusted standing still cannot exceed the physical pool.

### CCH-H6 - The combine hire bypasses `harvest_field` gates (trafficability, frost risk, dated windows, bin-full)

- **Evidence:** `harvest_field` refuses untrafficable ground unless `trafficOverride` (`src/farmbench/tools/registry-work-order-harvest.ts:298`), applies the frost gate with a persisted quality risk (`:533-570`), and enforces catalog harvest windows. `hire_contractor`'s harvest branch (`hire-contractor.ts:866-994`) checks none of them and stamps no `frostQualityRisk`; the bin-full requeue is also skipped because the synthetic order is not in `state.workOrders` (`crop-completion-harvest.ts:701-737`).
- **Consequence:** A contractor can cut a frozen or waterlogged field with no override and no frost-quality price, and can mint grain with no bin space.
- **Fix:** Reuse the harvest booking validators in the contractor branch (trafficability/override, `frostHarvestGate`, catalog window) and stamp `effectData.frostQualityRisk`; either honour the bin-full path or document and test the deliberate exemption.
- **Positive regression:** A frost-sensitive mature stand with no override is refused with the same gate and enabling tool as `harvest_field`; with an override the risk is persisted and priced.
- **Negative regression:** A dry, trafficable field harvests exactly as today.

### CCH-H7 - The constant synthetic harvest id blocks a second immediate harvest

- **Evidence:** The immediate order id is the literal `WO-CONTRACTOR-HARVEST` (`hire-contractor.ts:964`); the lot id is `L-${order.id}` (`crop-completion-harvest.ts:1408`), and the settings notice id is also order-id-based (`:1740`). The dispatcher runs `assertStateInvariants` after every mutation (`src/farmbench/runner/dispatcher.ts:1620`) and enforces unique inventory ids (`src/farmbench/engine/state/invariants.ts:1354-1376`).
- **Consequence:** A second immediate combine harvest on another field is rejected as `INVARIANT_VIOLATION` (duplicate inventory lot) until the first lot is sold.
- **Fix:** Allocate a unique synthetic id from the persisted work-order sequence (e.g., allocate `workOrderIdSequence` before the completion and use `<id>-C` for both the synthetic order and the persisted order).
- **Positive regression:** Two fields harvested in one run produce `L-WO-...-1` and `L-WO-...-2`, both unique, both saleable.
- **Negative regression:** A single harvest keeps its one lot and one persisted order.

### CCH-H8 - Booking ids are recycled into settlement notice and deferral guards

- **Evidence:** Ids are `CONTRACTOR-<service>-<startDay>-<n>` using the smallest free sequence among current bookings (`hire-contractor.ts:613-621`). Settlement skips an item entirely when `NOTICE-CONTRACTOR-BOOKING-<id>` already exists (`coop-system.ts:1154-1155`), keeps deferral counters under `contractor_booking_deferrals:<id>` (`:1158-1159`, `:1216-1245`), and writes id-only expiry/window notices (`:1177`, `:1205`).
- **Consequence:** After a booking with an id is settled, a later booking can reuse it: if the old settlement notice exists the new booking is never settled or expired (a permanent NAV liability); if an old expiry notice exists, the new expiry appends a duplicate notice id and fails the notice-uniqueness invariant. Deferral counts also leak across bookings.
- **Fix:** Allocate booking ids from a persisted high-water sequence (mirroring `allocateWorkOrderId`), and key notices/deferrals by a settlement once-key that includes `dueYearIndex` and the sequence rather than the recycled id.
- **Positive regression:** Booking, settling and rebooking the same service/day in a later year produces distinct ids and settles normally.
- **Negative regression:** Replaying the same Night twice still cannot settle or notice a booking twice.

---

## Medium

### CCH-M1 - `contractorCombine` forces grain-combine physics onto every harvested crop

- **Evidence:** `isCombine = contractorCombine || (harvestMachine ...)` (`crop-completion-harvest.ts:1015-1022`); the immediate path always sets `contractorCombine: true` (`hire-contractor.ts:952-962`), so the 2% base rotor loss (`crop-completion-harvest.ts:1023-1031`) and caller combine settings apply to potato, sugar beet and produce harvests.
- **Fix:** Gate the combine branch on a grain-combine crop predicate (or pass an explicit `combine: false` for root/produce services) so a trailed lifter has no concave.
- **Positive regression:** A potato contractor harvest has zero rotor loss even with combine settings supplied.
- **Negative regression:** A corn contractor harvest still applies the 2% base and supplied settings.

### CCH-M2 - The observation booking row quotes a different rate than the booking gate charges

- **Evidence:** `quotedRatePerAcre` uses the seeded-only `contractorWeekQuote(...).quotedRateCents` while `remainingCapacityPct` beside it uses `contractorAdjustedRemainingPct` (`observe-views.ts:5454-5495`).
- **Fix:** Derive the row's quote from the same adjusted remaining percentage the gate uses (or publish both with explicit labels).
- **Positive regression:** At a non-neutral score or with prior bookings, the row's quote equals `ratePerAcreCents` on the booking.
- **Negative regression:** At score 50 with no bookings the row is unchanged.

### CCH-M3 - `get_contractor_rate` ignores standing and this farm's bookings

- **Evidence:** The handler prices `contractorWeekQuote(...)` directly (`src/farmbench/tools/registry/markets.ts:295-355`); the hire gate prices `contractorAdjustedRemainingPct`.
- **Fix:** Build the quote with `contractorContext(state, service, weekIndex)` like `get_contractor_market`, and publish the adjustment basis.
- **Positive regression:** The advisory rate equals the charged rate for the same week/standing/bookings.
- **Negative regression:** An unknown service still returns `UNKNOWN_SERVICE`.

### CCH-M4 - Machinery market `bookedCrewDays` folds standing into a booked figure

- **Evidence:** `bookedCrewDays = round(pool*(1-adjusted/100))` where `adjusted` includes the standing factor (`machinery.ts:472-488`); `seededBookedCrewDays` is the real seeded figure.
- **Fix:** Publish `bookedCrewDays = seededBookedCrewDays + ownBookings` and keep the standing-adjusted allocation in its own field.
- **Positive regression:** At score 100 with no own bookings, `bookedCrewDays` equals `seededBookedCrewDays`.
- **Negative regression:** With an own booking, `bookedCrewDays` rises by exactly its crew-days.

### CCH-M5 - `get_competitors` scales contractor capacity by arena share while the booking gate does not

- **Evidence:** `contractorSharePct = farmContractorSharePct` when `contractorSource === 'npc_arena'`, then `remainingCapacityPct` is multiplied by it (`src/farmbench/tools/registry/advanced-systems.ts:2985-3066`), while `bookContractor` uses the unscaled pool (`contractor-capacity.ts:363-436`).
- **Fix:** Make the readout report the same figures as `get_contractor_market`, or apply the arena share in the booking gate too; one authority.
- **Positive regression:** `get_competitors`, `get_contractor_market` and a successful booking agree on remaining capacity for a week.
- **Negative regression:** With no competitors the arena share is 100 and all readouts stay unchanged.

### CCH-M6 - `PUBLISHED_CONTRACTOR_SERVICES` omits `baling` and `drill`, which `hire_contractor` accepts

- **Evidence:** The published list has 7 services (`advanced-systems.ts:179-187`); `hire_contractor` accepts 9 (`hire-contractor.ts:229-239`). `get_shared_market` refuses the two with `VALIDATION_ERROR` and the enum excludes them (`foundation.ts:213-236`, `:1240-1260`).
- **Fix:** Publish all `CONTRACTOR_SERVICE_IDS` (or document and enforce the exclusion on the hire tool too).
- **Positive regression:** `get_shared_market service:baling` returns the baling quote.
- **Negative regression:** An unknown service still returns `VALIDATION_ERROR` with the allowed list.

### CCH-M7 - The cancel tool refuses a penalty the engine can settle through payable

- **Evidence:** `cancel_contractor_booking` returns `INSUFFICIENT_FUNDS` when `penalty > cash` (`machinery.ts:2005-2016`), but `settleBookingForfeiture` books the same penalty to `accounts_payable` when cash is short (`coop-system.ts:763-783`).
- **Fix:** Remove the cash gate (or name the payable outcome) and let `settleBookingForfeiture` decide.
- **Positive regression:** A cash-poor farm cancels, pays what it can, and accrues the rest as payable.
- **Negative regression:** A cash-rich farm's cancellation posts exactly the same 25% as today.

### CCH-M8 - No combine-harvest booking alert

- **Evidence:** `tillBookingAlerts` covers only `till` (`observe-alerts.ts:2895-2930`); `contractorBookingAlerts` covers `baling`, `plant`, `drill` (`:2932-2990`); combine bookings appear only in the observation slice.
- **Fix:** Add `combine_harvest` to the booking alerts with due day, stand stage, maturity/defer risk, penalty and `hire_contractor`/`cancel_contractor_booking` next tools.
- **Positive regression:** A booked combine harvest on an immature stand raises an alert naming `advance_one_day` and the penalty.
- **Negative regression:** A settled booking raises no alert.

### CCH-M9 - `crewPoolStatus` publishes seeded capacity only

- **Evidence:** It reads `contractorWeekQuote` with no own bookings or standing (`workforce.ts:1241-1283`).
- **Fix:** Add the same `contractorContext` used by the booking gate and label seeded vs adjusted.
- **Positive regression:** After a booking the status remaining drops by the booked share.
- **Negative regression:** On a clean farm it equals the seeded quote.

### CCH-M10 - Two cancellation-penalty bases are exported

- **Evidence:** `cancellationPenaltyCents(rateCents, crewDays) = rate*crewDays*0.25` (`contractor-capacity.ts:480-491`) versus the live locked-cost basis `cancellationPenaltyFromCostCents` (`:496-500`).
- **Fix:** Make the public helper take the locked cost (or deprecate the crew-day form and document the basis).
- **Positive regression:** The helper and every live caller agree for a 40-acre booking.
- **Negative regression:** A 10-acre, 1-crew-day booking still yields the same number under both.

### CCH-M11 - `nextWeekWithCapacityFor` ignores the physical cap, so `nextAvailableWeek` can be unbookable

- **Evidence:** It computes `floor(remaining/100*pool)` from `contractorAdjustedRemainingPct` (`contractor-capacity.ts:254-280`) while `bookContractor` caps at `contractorAvailableCrewDays` (`:464-477`). `nextAvailableWeekForService` repeats the uncapped formula (`hire-contractor.ts:172-197`).
- **Fix:** Use `contractorAvailableCrewDays` inside the scan.
- **Positive regression:** With score 100 and half the pool already booked, the reported next week actually accepts the requested crew-days.
- **Negative regression:** Neutral standing keeps the current answer.

### CCH-M12 - Pay-without-harvest when the crops catalog is absent (prior CH-01, still open)

- **Evidence:** With `context?.catalog?.crops === undefined`, the harvest branch is skipped (`hire-contractor.ts:866-994`) but the fee, work order and +2 still post (`:1211-1276`).
- **Fix:** Refuse a harvest service with a specific `CATALOG_REQUIRED`/`ENABLING_TOOL_REQUIRED` result before charging, or only post the fee after the harvest effect is known to have applied.
- **Positive regression:** A catalog-less harvest call returns a refusal with `enablingTool: harvest_field` and no cash movement.
- **Negative regression:** A catalog-backed harvest is byte-identical.

### CCH-M13 - A contractor harvest books rock-damage repairs against the farm

- **Evidence:** `machineId: 'CONTRACTOR'` has no rock trap, so `rockIngestionOutcome` returns 25,000c on a stony field and `postHarvestLedger` debits `repairs`/`cash` (`crop-completion-harvest.ts:553-573`, `:1072-1079`; `harvest.ts:516-527`), with no machine condition change.
- **Fix:** Skip machine-repair postings when `order.machineId === 'CONTRACTOR'` (or price the risk into the contractor rate explicitly).
- **Positive regression:** A stony-field contractor harvest posts no `repairs` entry.
- **Negative regression:** An owned combine on the same field still posts the repair.

### CCH-M14 - The harvest summary omits the contractor's locked cost

- **Evidence:** Summary `costCents` is stand harvest cost plus repair delta (`crop-completion-harvest.ts:1723-1731`), not the contractor fee posted beside it.
- **Fix:** Pass the settlement's contractor cost into `upsertHarvestSummary` (or record it as an explicit cost line).
- **Positive regression:** Summary `netCents` reconciles to the lot book value minus the contractor fee and repairs.
- **Negative regression:** An owned-machine harvest keeps its current summary.

---

## Low

### CCH-L1 - The documented nine-week-ahead scan is actually an eight-week horizon

- **Evidence:** `nextWeekWithCapacityFor` scans `quotes.length = 8` (`contractor-capacity.ts:254-280`), the handler rejects `startWeek > currentWeek + 7` (`hire-contractor.ts:502-538`), and the tests pin "exactly eight weeks" (`lat.md/tests/unit-root.md:77`). The prompt describes a 9-week scan.
- **Fix:** Either extend the horizon to nine weeks or correct the product description. Note that from before week 22 the week-30 peak cannot be seen.
- **Positive regression:** A start week 9 weeks out is bookable when the pool has room.
- **Negative regression:** A start week beyond the horizon still returns `CONTRACTOR_UNAVAILABLE` with the horizon end.

### CCH-L2 - A zero-capacity week is published as a zero-cent rate

- **Evidence:** `contractorWeekQuote` sets `quotedRateCents: 0` when remaining is 0 (`contractor-capacity.ts:343-355`) while `contractorRate` would throw `CONTRACTOR_UNAVAILABLE`.
- **Fix:** Publish `quotedRateCents: null` with `unavailable: true`, or the refusal code.
- **Positive regression:** A 0% week reads as unavailable, never free.
- **Negative regression:** A positive-capacity week keeps its dime-ceiled rate.

### CCH-L3 - `CONTRACTOR_SERVICE_LABELS` is declared twice

- **Evidence:** `contractor-capacity.ts:40-52` and `machinery.ts:415-425`.
- **Fix:** Re-export one table from `contractor-capacity.ts`.
- **Positive regression:** A label change in one place reaches every readout.
- **Negative regression:** All current labels stay identical.

### CCH-L4 - `offeredRateCents` is a dead option on `bookContractor`

- **Evidence:** Declared (`contractor-capacity.ts:368`), passed (`hire-contractor.ts:552`), never read.
- **Fix:** Remove it or use it to produce the ignored-offer echo.
- **Positive regression:** The handler's over-market offer is still echoed once.
- **Negative regression:** Capacity and rate are unchanged.

### CCH-L5 - The scheduler's capacity-shortfall notice suggests `hire_contractor` for operations it cannot immediately cover

- **Evidence:** The generic notice says `hire_contractor can cover ${order.operation}` (`src/farmbench/engine/scheduler/index.ts:1383-1400`), but immediate plant/drill is rejected and spraying needs a product/rate.
- **Fix:** Make the suggestion operation-aware (harvest -> `hire_contractor`; plant -> `plant_field`; spray -> `spray_field`).
- **Positive regression:** A stalled planting order points at `plant_field`.
- **Negative regression:** A stalled harvest order still points at `hire_contractor`.

### CCH-L6 - Multi-week bookings are attributed to one week in observation

- **Evidence:** Observation uses the due-day week for the whole `crewDays` (`observe-views.ts:5435`, `:5518-5523`), while the booking gate splits across `startDay..endDay` (`hire-contractor.ts:131-138`).
- **Fix:** Reuse one helper for both (e.g., export `crewDaysByWeekForBooking`).
- **Positive regression:** A two-week booking reduces both weeks' remaining capacity in the observation.
- **Negative regression:** A single-week booking is unchanged.

### CCH-L7 - A non-numeric rate is silently ignored in the booking path

- **Evidence:** `typeof rateRaw === 'number' ? rateRaw : undefined` (`hire-contractor.ts:539-545`), then no validation when `offeredRate` is undefined (`:584-601`).
- **Fix:** When `rateCentsPerAcre`/`rate` is supplied, validate it as a whole number like the immediate path does (`:755-771`).
- **Positive regression:** `rate: "high"` returns `VALIDATION_ERROR`.
- **Negative regression:** Omitting the rate still books at the quote.

### CCH-L8 - The hire result does not publish the reputation delta (prior CJ-A2, still open)

- **Evidence:** `adjustReputation(..., 2, 'contractor job honoured')` is applied but the returned data has no delta field (`hire-contractor.ts:1262-1316`); the booking result also omits it (`:674-712`).
- **Fix:** Add `reputationDelta: 2` and `contractorScoreAfter` to the hire and settlement result data.
- **Positive regression:** A successful hire reports +2 and the resulting score.
- **Negative regression:** Cost, crew-days and locked cost are unchanged.

---

## Prior-report disposition

- `CJ-A1` (shared-pool economics not exposed): **resolved** - booked share, index, peak week and next week with capacity are published by `get_machinery_status`, `get_contractor_market` and the observation slice.
- `CJ-A2` (reputation delta not published): **still open** - carried forward as CCH-L8.
