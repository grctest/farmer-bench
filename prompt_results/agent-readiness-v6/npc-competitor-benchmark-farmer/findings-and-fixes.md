# 109 — Findings and fixes (ranked)

All classes source-verified unless noted. No runtime behaviour claimed.

## F109-01 — High — Contractor contention published but not applied (prompt still-open, CONFIRMED)
- Evidence: `shareArenaCapacity` called only in `get_competitors` readout (`tools/registry/advanced-systems.ts:2441-2450`), scaling displayed `remainingCapacityPct` (`:2511-2517`). Booking path `contractorContext` (`tools/registry/machinery/hire-contractor.ts:132-141`), `nextAvailableWeekForService:160-185`, and `bookContractor` (`engine/contractor-capacity.ts:354-431`) use only farm bookings + reputation. Observe contractor view (grep `contractorAdjustedRemainingPct` in `observe-views.ts`) likewise has no NPC term.
- Exact fix: in `hire-contractor.ts#contractorContext` return also `npcContractorSharePct` from `competitorArenaSummary(state.competitors)`/`shareArenaCapacity`; in `engine/contractor-capacity.ts#bookContractor` add optional `npcCapacitySharePct` and cap `availableCrewDays` by `floor(physicalFree * (1-share))` (and symmetrically in `nextWeekWithCapacityFor` callers).
- Regression (+): catalog arena present (pct sum >0), quote pool 100 crew-days → booking crewDays above farm share fails `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` unchanged in shape. Regression (−): no competitors in catalog → booking results byte-identical to today.

## F109-03 — High — Elevator saturation + per-destination double count
- Evidence: `competitorBookedUnits` pct-of-5000 (`competitor-arena.ts:28-38`), catalog pct sum 120 → capped 5,000/day every slot (`:121-124`); that single 5,000 subtracted from every destination's daily band at booking (`logistics.ts:683-685,1309-1311`; bands `receiving.json`: 2000–8000). Elevator/spot_elevator (5000) can never accept a positive in-window load.
- Exact fix: normalize in `createCompetitorArenaState`/`elevatorSlots`: allocate `bookedUnits` scaled so Σowners ≤ capacity and key slots by destination; change `competitorQueueBuForDay(state,day)` (`logistics.ts:287`) to `(state,day,dest)` filtering slot destination.
- Regression (+): 1,000 bu to `spot_elevator` succeeds when NPC allocated share leaves ≥1,000. Regression (−): Σ NPC booked across destinations ≤5,000/day asserted.

## F109-05 — Medium — Shared basis/queue never reaches settlement
- Evidence: `clearSharedMarket` (`runner/competitors.ts:165-208`) called only at `advanced-systems.ts:2463-2468` with `elevatorCapacityBu = summary.elevatorCapacityUnits` = 7-slot sum (35,000), inflating `farmAllocationBu`. No caller in sale pricing (grep-verified).
- Exact fix: either (a) apply `localBasisCents` in `sellSpotLot`/`settle_elevator` quote path citing arena supply, passing daily capacity not slot-sum; or (b) relabel readout fields advisory-only in tool description/lat. (a) preferred for this persona.
- Regression (+): zero farm supply + NPC acres>0 measurably lowers realized basis vs no-arena control. Regression (−): no catalog competitors → prices unchanged.

## F109-04 — Medium — Queue blind beyond 7-day window and across years
- Evidence: slots built only `[startDay, startDay+7)` (`competitor-arena.ts:125-149`); `competitorQueueBuForDay` filters `slot.day===day` ignoring year (`logistics.ts:287-295`); booking gates pass only `dueDay` (`:683,1309`) though they compute `dueYearIndex`.
- Exact fix: derive NPC booked for any (day,year) analytically from `state.competitors.competitors[].contractorCapacityPct` (same capped-sum helper) in `competitorQueryBuForDay`; thread `dueYearIndex`.
- Regression (+): `schedule_delivery` at day+30 shows same NPC booked as day+3. Regression (−): in-window behaviour unchanged.

## F109-02b — Medium — Two divergent NPC advancement formulas (replaces prompt F109-02)
- Prompt F109-02 original (two `DAILY_RETURN_BPS` tables): **resolved** — single definition `engine/competitor-arena.ts:41-47`; `runner/competitors.ts:19-22` re-exports it; `validity/competitors.ts:17` re-exports. Do not re-report that form.
- Remaining divergence: engine tick (`competitor-arena.ts:278-296`) adds custom-work/capacity/noise; runner `advanceCompetitorArena` (`runner/competitors.ts:113-135`) lacks them, so validity-lane previews cannot match live NAV path.
- Exact fix: extract one return-bps helper in `competitor-arena.ts` used by both, or delete runner advancement and delegate via adapter.
- Regression (+): same catalog/seed/day → engine and runner NAVs equal. Regression (−): `priceStrengthPct` out of [-100,100] still throws.

## F109-06 — Low — Slot `ownerId` mislabels aggregate booking
- Evidence: `elevatorSlots` sets `bookedUnits`=Σ all owners capped, but `ownerId` rotates one owner per slot day (`competitor-arena.ts:135-147`); observe republishes it (`observe-views.ts:1442`).
- Exact fix: drop `ownerId` from slot/observation, or set per-slot `bookedUnits` to that owner's units.
- Regression (+): slot owner units sum to slot bookedUnits. Regression (−): no-owner catalog still builds slots.

## F109-07 — Low — `relativeNavEvidence` dead validity lane
- Evidence: defined `validity/competitors.ts:33`; grep in `src/**/*.ts` finds no caller.
- Exact fix: wire into fairness evidence writer or remove export from validity barrel.
- Regression (+): evidence writer output contains `farmRank/beatingFarm`. Regression (−): leaderboard still builds from records only.
