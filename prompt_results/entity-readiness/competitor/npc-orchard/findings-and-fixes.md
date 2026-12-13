# Findings and fixes - npc-orchard

Source-only audit of the current tree. No source, test, catalog, config or `lat.md` file was modified. Every finding names the exact symbol and a proposed positive and negative regression scenario.

## NO-01 (High) - NPC contractor capacity is display-only

- Where: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (`:226-260`), called only at `src/farmbench/tools/registry/advanced-systems.ts:2795-2804`; real booking `src/farmbench/tools/registry/machinery/hire-contractor.ts:190-201` via `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct` (`:440-450`).
- Evidence: `hire_contractor` never reads `state.competitors`; its context is `{bookedCrewDays, contractorScore}` (`hire-contractor.ts:140-146`).
- Impact: the 20% orchard share exists only in a printed number; booking prices ignore it.
- Fix: feed the arena share into the contractor pool authority or drop it from the readout.
- Positive regression: with the arena present, booking capacity is lower than without it.
- Negative regression: no-competitor runs are bit-identical.

## NO-02 (High) - Shared-market clearing is display-only

- Where: `src/farmbench/runner/competitors.ts#clearSharedMarket` (`:165-211`), called only at `advanced-systems.ts:2817-2822`.
- Evidence: no sale handler consumes `SharedMarketClearing`; prices come from `marketPrice` and channel terms.
- Impact: NPC supply and the derived local basis have no economic consequence.
- Fix: feed clearing into the sale price authority, or label the readout advisory.
- Positive regression: more NPC supply lowers the farm's quoted local price.
- Negative regression: no arena, unchanged prices.

## NO-03 (High) - Saturation and cosmetic attribution make this NPC economically invisible

- Where: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (`:110-150`); `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (`:290-298`), `scheduleHaulBooking` (`:687-700`), `schedule_delivery` (`:1355-1390`).
- Evidence: shares sum to 120% of the 5,000 bu cap (`competitor-arena.ts:22-23`, `:121-124`); the receiving band is also 5,000 (`receiving.json:4-14`); removing orchard (1,000) leaves 5,000 exactly. `ownerId` is round-robin (`:135-147`) and disagrees with `bookedUnitsByOwner` (`:219-235`).
- Fix: normalise shares to one pool, attribute truthfully, publish marginal occupancy.
- Positive regression: removing orchard changes the aggregate.
- Negative regression: no day exceeds capacity.

## NO-04 (Medium) - No downside in the NPC NAV path

- Where: `competitor-arena.ts:282-318`.
- Evidence: `returnBps = daily + customWorkBps + capacityBps + phaseNoise`; minimum for orchard is 12 bps.
- Fix: downside term tied to behaviour/market; bound compounding.
- Positive regression: an NPC can lose NAV in a bad week.
- Negative regression: adjustment still gated on the arena.

## NO-05 (Medium) - Two arena models

- Where: `src/farmbench/engine/competitor-arena.ts` versus `src/farmbench/runner/competitors.ts` (`advanceCompetitorArena` `:93-132`, used only by `src/farmbench/validity/competitors.ts`).
- Evidence: different return formulas; `get_competitors` mixes persisted rows with runner clearing/ranking (`advanced-systems.ts:2771-2822`).
- Fix: one arena authority.
- Positive regression: ranking from persisted NAV.
- Negative regression: no hidden NAV exposed.

## NO-06 (Low) - No refusal path on the read-only tool

- Where: `advanced-systems.ts:2756-2900`.
- Fix: occupancy status plus enabling tool, or document read-only scope.
- Positive regression: full queue returns `FULL` and the next tool.
- Negative regression: non-full day stays `OK`.

## NO-07 (Low) - `starting_parcel_ids` unused

- Where: validated at `src/farmbench/catalog/loader.ts:739-742`; no engine reader.
- Fix: model holdings or drop the field.
- Positive regression: acreage derives from parcels.
- Negative regression: unknown parcel still fails to load.

## NO-08 (Low) - Phantom farm reservation after cancellation

- Where: only writer `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` (`:307-328`); preserved by `competitor-arena.ts:143-146`.
- Fix: decrement on cancellation.
- Positive regression: cancelled delivery leaves no mirror.
- Negative regression: the gate still reads `state.scheduled`.

## Collisions

NO-01..NO-05 are the same shared root causes as the hansen, prairie and willow reports - fix once in the arena/contractor authorities.
