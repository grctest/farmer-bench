# Findings and fixes — `till` (Custom tillage)

Counts: **Critical 0 · High 2 · Medium 7 · Low 12 (21 total)**.

Every finding is source-verified against the current working tree. No runtime probe was authorized, so "effect" statements are about code paths, not observed runs.

---

## CT-01 (High) — Immediate hire never draws down the seeded crew-day pool

- **Location.** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` immediate branch (L714–747, L1232–1276); `src/farmbench/engine/contractor-capacity.ts#bookContractor`.
- **Evidence.** The immediate path calls `bookContractor` only to obtain a rate (so the week's capacity is checked once), then returns a state with a completed work order and a ledger entry. It never appends a `contractor_booking`, so `bookedCrewDaysForWeek` (which reads `state.scheduled`) never sees it. Repeated same-week hires each see the same undrawn pool and the same quote; the 8-week horizon and the "physical pool" constraint apply only to the booked-window branch.
- **Impact.** The central scarcity claim of the service ("a seeded physical crew pool that money cannot buy away") is not enforced on the default synchronous path. An agent can hire repeatedly per week as long as cash allows, and its own demand never raises the price.
- **Fix.** In the immediate branch, record a consumed crew-day drawdown that `bookedCrewDaysForWeek` reads (a separate persisted drawdown record, or a booking marked consumed so Night cannot re-apply the effect), before applying the field effect. Alternatively route immediate `till` entirely through the booked path and settle at Night.
- **Positive regression.** Two 40-acre immediate tills in the same week: the second quote shows lower `remainingCapacityPct` than the first, and a third is refused once the pool is exhausted.
- **Negative regression.** A single immediate till still charges exactly `round(quote × acres)` once and applies the field effect once.

## CT-02 (High) — Contractor till never prepares the seedbed seam

- **Location.** `hire-contractor.ts` L1187–1207; `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` L872–893; consumer `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` L1906–1913.
- **Evidence.** `seedbedPrepared`/`seedbedQuality`/`seedbedYearIndex` are written only when `order.effectData.kind === 'till_soil'`. Both contractor paths build a synthetic order without `effectData`, so `tillEffect` is `undefined`, `seedbedQuality` is 0, and the seedbed stamp is `{}`. Planting's establishment bonus requires `seedbedPrepared === true` in the same year (`crop-interventions.ts` L108–126).
- **Impact.** The "seedbed preparation" purpose of the service is not delivered. The pass changes residue/compaction/weeds, but the one directly modelled seedbed credit is unreachable, while an owned-machine till can earn it.
- **Fix.** Set `effectData: { kind: 'till_soil', depthCm, passes }` on the synthetic order in both paths, reading `depthCm`/`passes` with the same bounds as `planTillEffect` (defaults 10 cm / 1 pass), or make `applyFieldOperationCompletion` derive a default till plan when none is supplied.
- **Positive regression.** After a contractor till, `field.seedbedPrepared === true`, `seedbedQuality > 0`, `seedbedYearIndex === clock.yearIndex`, and the planting establishment factor is above 1 in the same year.
- **Negative regression.** A previous-year seedbed stamp yields no bonus; the no-till refusal and the single ledger charge are unchanged, and residue/compaction move only through the seedbed-quality term.

## CT-03 (Medium) — No work-window weather gate on contractor till

- **Location.** `hire-contractor.ts` L306–332 (only tillage-plan and trafficability gates); `src/farmbench/tools/registry-work-orders.ts` L1058–1074 (owned path applies `workWindowGateForOrder`); `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` L331–338.
- **Evidence.** `till` maps to the `outdoor` window (lightning/smoke). The owned till path checks it; the contractor hire and the Night settlement do not. Trafficability is checked, but the window is not.
- **Impact.** A contractor till can run on a lightning or smoke-restricted day that would hold the same operation with owned equipment.
- **Fix.** In `hireContractorToolEntry` before booking/effect and in the Night deferral, call `workWindowGateForOrder(state, 'till', isTrafficable(field.soil))` and refuse/defer with its code and enabling tool.
- **Positive regression.** On a closed window, the hire returns `LIGHTNING_WINDOW` or `SMOKE_RESTRICTED` with `enablingTool`.
- **Negative regression.** On an open window the hire completes as today.

## CT-04 (Medium) — Published availability can exceed bookable capacity

- **Location.** `src/farmbench/tools/registry/machinery.ts#contractorMarketView` L472–474 and L490–495; compare `contractor-capacity.ts#contractorAvailableCrewDays` L464–477 used by `bookContractor` L397–401.
- **Evidence.** The market view computes `availableCrewDays = floor(adjustedRemainingPct/100 × pool)` where `adjustedRemainingPct` is reputation-adjusted. `bookContractor` additionally caps at the physical free crew-days. With score 100 (factor 1.2) and 20% physical remaining, the view advertises 24% of the pool. `nextAvailableWeek` is the first week with ≥1 crew-day, not enough for the requested job.
- **Impact.** A trusted agent is shown crew-days it cannot book, and `nextAvailableWeek` can point at an unusable week.
- **Fix.** Use `contractorAvailableCrewDays(quote, context)` in `contractorMarketView`, and compute `nextAvailableWeek` with `nextWeekWithCapacityFor(weeks, 0, crewDays)` for the job size.
- **Positive regression.** At score 100 and 20% physical remaining, `availableCrewDays` equals `floor(0.20 × pool)`.
- **Negative regression.** At score 50 the row is unchanged.

## CT-05 (Medium) — Four disagreeing booked-crew-day/quote computations

- **Location.** `hire-contractor.ts#bookedCrewDaysForWeek` L113–140; `src/farmbench/engine/observe-views.ts` L5518–5523 and L5689–5694; `src/farmbench/tools/registry/foundation.ts` L940–949, L976–985; `src/farmbench/tools/registry/advanced-systems.ts` L3019–3029; `src/farmbench/tools/registry/markets.ts#get_contractor_rate` L326–345.
- **Evidence.** The booking gate splits a booking's crew-days across the weeks its spec window spans; observation counts the full quantity in `weekIndex`; the shared market counts the full quantity in the due-day week; `get_contractor_rate` ignores this farm's bookings and standing entirely.
- **Impact.** The same booking reports different remaining capacity and rate on different surfaces, so an agent cannot reconcile "what I see" with "what I will be charged".
- **Fix.** Export one `bookedCrewDaysForWeek(state, service, weekIndex)` from `contractor-capacity.ts` and use it in every surface (and in `get_contractor_rate`'s context).
- **Positive regression.** For one 4-crew-day booking spanning two weeks, all four surfaces report the same per-week drawdown.
- **Negative regression.** With no bookings every surface equals the seeded quote.

## CT-06 (Medium) — Standing prices the rate, not only capacity

- **Location.** `contractor-capacity.ts#bookContractor` L389–405; `machinery.ts#contractorMarketView` L463–471.
- **Evidence.** `remainingCapacityPct` passed to `contractorQuotedRateCents` is `contractorAdjustedRemainingPct`, which already multiplied by `0.8 + score/250`. The same physical scarcity therefore yields a lower rate at score 100 and a higher rate at score 0. The documentation describes standing as a capacity/priority signal only.
- **Impact.** Reputation silently changes price, not just allocation, and an agent comparing two farms' quotes cannot attribute the difference to scarcity.
- **Fix.** Price from the physical remaining percentage (`contractorRemainingCapacityPct(pool, booked + context.booked)`) and keep `reputationAdjustedContractorCapacityPct` only for the capacity gate and display.
- **Positive regression.** At the same booked share, score 0 and score 100 quote the same cents/acre.
- **Negative regression.** Capacity still differs (0.8× vs 1.2×) between the two scores.

## CT-07 (Medium) — Night no-till skip waives the cancellation term

- **Location.** `src/farmbench/engine/coop-system.ts` L1247–1270.
- **Evidence.** A due till booking whose field became no-till is deleted with a notice and no charge, while every other abandoned booking forfeits 25% and −3 standing. Changing `set_tillage_system` before the due day is therefore a free cancellation.
- **Impact.** The locked-booking term is optional; an agent can exit a regretted booking at zero cost.
- **Fix.** Call `settleBookingForfeiture(next, item, clock, reason)` (or an explicitly documented waiver code with no free capacity release).
- **Positive regression.** Setting the field to no-till before the due day forfeits 25% and −3.
- **Negative regression.** A booking on a conventional field still settles normally.

## CT-08 (Medium) — Cross-year booking-id reuse can strand a booking forever

- **Location.** `hire-contractor.ts` L615–621 (id prefix without year); `coop-system.ts` L1154–1155 and L1440–1448 (notice-id dedupe).
- **Evidence.** Ids are `CONTRACTOR-${service}-${startDay}-${sequence}` with the sequence derived only from currently scheduled items. After a year-0 booking settles, `NOTICE-CONTRACTOR-BOOKING-${id}` stays in `state.notices`. A year-1 booking for the same service/startDay reuses the id and is skipped by the `continue` before the expiry/cash checks, so it is never charged, applied or expired, and remains a NAV liability until manually cancelled.
- **Impact.** Repeat-cycle state can become permanently stuck; the agent sees a live booking that will never execute.
- **Fix.** Include `dueYearIndex` in the booking id (or key the settlement notice by id + due year, or ignore notices older than the booking's due year).
- **Positive regression.** Book day 100 in year 0, settle it, then book day 100 in year 1: the second booking settles.
- **Negative regression.** Re-running the same Night does not double-post the first booking.

## CT-09 (Low) — 8-week horizon checked with the in-year week index

- **Location.** `hire-contractor.ts` L496–538.
- **Evidence.** `startWeek` is derived from `startDay` alone and compared with today's `currentWeek`; `bookingYearIndex` is computed separately. A `startDay` earlier than today rolls to next year week 0, which passes `startWeek > currentWeek + 7` even though it is ~51 weeks away.
- **Impact.** The published horizon is bypassable for next-year bookings.
- **Fix.** Compare absolute week ordinals (`bookingYearIndex × 52 + startWeek` vs `clock.yearIndex × 52 + currentWeek + 7`).
- **Positive regression.** A past `startDay` (next-year week 0) is refused as beyond horizon.
- **Negative regression.** A start day within the 8-week window still books.

## CT-10 (Low) — Overlap check ignores the year

- **Location.** `hire-contractor.ts` L438–456.
- **Evidence.** The overlap predicate compares `startDay`/`endDay` numbers only, not `dueYearIndex`.
- **Impact.** The same field/service window in a different year is falsely refused.
- **Fix.** Include `dueYearIndex` in the comparison.
- **Positive regression.** The same window in consecutive years can be booked.
- **Negative regression.** Same-year overlaps are still refused.

## CT-11 (Low) — `contractorSpec.startDay` missing from the type; `settled` never written

- **Location.** `src/farmbench/engine/state/record-state.ts#ScheduledItemState` L92–106, L115–116.
- **Evidence.** `hire-contractor.ts` persists `startDay` inside `contractorSpec` and readers cast to `{startDay?: number}`; the declared type omits it. `settled` is read by NAV (`scoring.ts` L1570) but no writer sets it.
- **Impact.** Type-checking cannot cover a persisted field, and a dead field suggests a settlement flag that does not exist.
- **Fix.** Declare `readonly startDay?: number` and remove the casts; delete `settled` or add its writer.
- **Positive regression.** Typecheck covers `contractorSpec.startDay`.
- **Negative regression.** Older items without it still fall back to `dueDay`.

## CT-12 (Low) — Booked till leaves no work-order record

- **Location.** `coop-system.ts` L1039–1050 vs `hire-contractor.ts` L1232–1271.
- **Evidence.** The immediate path appends a completed contractor order; the booked path applies the field effect and returns state without a `state.workOrders` entry.
- **Impact.** No audit trail/field-history record for settled booked till, and the two paths are not reconcilable.
- **Fix.** Allocate an order id and append the completed order in the booked path as well.
- **Positive regression.** A settled booked till appears in `state.workOrders`.
- **Negative regression.** No second ledger charge is posted.

## CT-13 (Low) — lat.md publishes peak week 6 for till, source owns 5

- **Location.** `lat.md/machinery-labor.md` L85 vs `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK.till` L101.
- **Evidence.** Doc: "`6` for till/plant/drill"; source: `till: 5`. Known documentation-only caveat C-04/TL-09.
- **Fix.** Correct the doc to 5 for till (plant/drill stay 6).
- **Positive regression.** Doc matches `PEAK_WEEK`.
- **Negative regression.** Plant/drill remain 6.

## CT-14 (Low) — lat.md says `applyContractorBookings` posts bookings

- **Location.** `lat.md/machinery-labor.md` L81 vs `contractor-capacity.ts#applyContractorBookings` L503–515.
- **Evidence.** The function only computes the remaining capacity percentage; posting happens in `settleDueContractorBookings` and `hire_contractor`.
- **Fix.** Reword the doc to "computes the booked-share drawdown".
- **Positive regression.** Doc names the real poster.
- **Negative regression.** The capacity formula is unchanged.

## CT-15 (Low) — Zero capacity published as a zero rate

- **Location.** `machinery.ts` L436–439; `observe-views.ts` L5703–5706; `foundation.ts` L957–960.
- **Evidence.** Views set `quotedRateCents: 0` at zero remaining, while `contractorRate` represents the same condition as a thrown `RangeError('CONTRACTOR_UNAVAILABLE')`.
- **Impact.** An agent can read 0 as free instead of unavailable.
- **Fix.** Publish `quotedRateCents: null` (or `unavailable: true`) at zero capacity.
- **Positive regression.** A zero-capacity week is clearly unavailable.
- **Negative regression.** Positive-capacity quotes are unchanged.

## CT-16 (Low) — `get_shared_market` service enum narrower than the hire surface

- **Location.** `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` L179–187 vs `CONTRACTOR_SERVICE_IDS`.
- **Evidence.** The read enum omits `drill` and `baling` while `hire_contractor` and `get_contractor_market` support them. `till` is included.
- **Fix.** Include all hireable services or document the narrower market view.
- **Positive regression.** `get_shared_market service=drill` returns a quote.
- **Negative regression.** `till` output is unchanged.

## CT-17 (Low) — Immediate hires farm +2 standing

- **Location.** `hire-contractor.ts` L1262–1276.
- **Evidence.** Each immediate hire applies +2 with no booking record and no weekly guard; standing clamps at 100. The cheapest repeat is a whole-field hire (40 acres on the opening field), so the cost is real but the increment is unbounded per week.
- **Fix.** Grant the +2 on an honoured booking (or once per service/week), and return the delta in the result.
- **Positive regression.** Five immediate hires in one week move standing by +2 once.
- **Negative regression.** A booked honoured job still grants +2.

## CT-18 (Medium) — `acres` silently overridden without `ignoredArgs`

- **Location.** `hire-contractor.ts` L349–372 and L680–711.
- **Evidence.** `requestedAcres` is validated (positive integer, ≤ field acres) and then `acres = field.acres`; the result reports `acres: field.acres` but never echoes the caller's value as ignored.
- **Impact.** An agent asking to till 10 of 40 acres is charged for 40 with no explicit signal beyond the returned acres.
- **Fix.** Refuse a partial request for whole-field services, or return `ignoredArgs: { acres: requestedAcres }` with the settled acreage.
- **Positive regression.** A 10-acre request on a 40-acre field is refused or reports `acres: 40` plus `ignoredArgs`.
- **Negative regression.** A whole-field request is unchanged.

## CT-19 (Low) — No conservation gate reads till residue

- **Location.** `src/farmbench/engine/programs.ts` L345/L378/L535/L628/L1082 (`conservationCompliant` is an application input); `crop-operations.ts` till branch (no residue gate).
- **Evidence.** Till removes residue (policy retention 0.5 conventional) but no compliance or erosion gate consumes the resulting cover at the pass; erosion settles per tick in agronomy.
- **Impact.** A residue-sensitive conservation rule cannot constrain the service.
- **Fix.** Either wire a residue-cover check into the till completion (warn/refuse when below a published threshold) or document that conservation compliance is program-application-only.
- **Positive regression.** A field below the cover threshold gets an explicit warning/refusal.
- **Negative regression.** Fields above the threshold are unchanged.

## CT-20 (Low) — Cover intercrop not terminated by till

- **Location.** `crop-operations.ts` L1621–1640 (termination only on `terminate_cover`) vs L1833–2039 (till branch).
- **Evidence.** A till pass changes residue and soil but leaves `field.intercrop` intact; `terminateIntercrop` is reached only from the `terminate_cover` operation in this function.
- **Impact.** A tilled cover crop keeps its live intercrop state. Whether that is intended is not documented on the till path.
- **Fix.** Terminate the intercrop in the till branch (reuse `terminateIntercrop`) or state explicitly in `lat.md/crop-operations.md`/`lat.md/crops.md` that `terminate_cover` is required before tillage.
- **Positive regression.** Tilling a cover intercrop clears it through biomass N and residue return.
- **Negative regression.** A field without an intercrop is unchanged.

## CT-21 (Low) — Unregistered `set_drainage_outlet` in a deferral notice

- **Location.** `coop-system.ts` L1304; compare `hire-contractor.ts` L327–329 and `observe-alerts.ts` L4414.
- **Evidence.** The saturated-soil deferral message says "Use set_drainage_outlet", which is not a registered tool; the hire handler names `manage_water_ops action:outlet` (registered at `water-operations.ts` L89/L281), and the notice-code map says `end_day`.
- **Impact.** An agent following the notice wastes calls on an unknown tool.
- **Fix.** Use `manage_water_ops action:outlet` in the message and align the notice-code map.
- **Positive regression.** The notice names a registered tool.
- **Negative regression.** The frozen-ground branch still points at waiting/`end_day`.
