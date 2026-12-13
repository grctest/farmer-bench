# Findings and fixes - npc-willow

Source-only audit of the current tree. No source, test, catalog, config or `lat.md` file was modified. Every finding names the exact symbol and a proposed positive and negative regression scenario.

## NW-01 (High) - NPC contractor capacity is display-only

- Where: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (`:226-260`), called only at `src/farmbench/tools/registry/advanced-systems.ts:2795-2804`; real booking `src/farmbench/tools/registry/machinery/hire-contractor.ts:190-201` via `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct` (`:440-450`).
- Evidence: `hire_contractor` never reads `state.competitors` (`hire-contractor.ts:140-146`).
- Impact: willow's 10% share exists only in the printed readout.
- Fix: feed the arena share into the contractor pool authority or drop it from the readout.
- Positive regression: arena presence lowers bookable capacity.
- Negative regression: no-competitor runs bit-identical.

## NW-02 (High) - Shared-market clearing is display-only

- Where: `src/farmbench/runner/competitors.ts#clearSharedMarket` (`:165-211`), called only at `advanced-systems.ts:2817-2822`.
- Evidence: no sale handler consumes `SharedMarketClearing`.
- Impact: NPC supply and the derived basis have no settlement effect.
- Fix: feed clearing into the sale price authority, or label it advisory.
- Positive regression: more NPC supply lowers the quoted local price.
- Negative regression: no arena, unchanged prices.

## NW-03 (High) - Saturation and cosmetic attribution

- Where: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (`:110-150`); `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (`:290-298`), `scheduleHaulBooking` (`:687-700`), `schedule_delivery` (`:1355-1390`).
- Evidence: sum 120% capped at 5,000 (`competitor-arena.ts:121-124`); receiving band 5,000 (`receiving.json:4-14`); removal of willow leaves 5,500 -> cap 5,000; `ownerId` round-robin (`:135-147`) contradicts `bookedUnitsByOwner` (`:219-235`).
- Fix: normalise shares, attribute truthfully, publish marginal occupancy.
- Positive regression: removing willow changes the aggregate.
- Negative regression: no day exceeds capacity.

## NW-04 (Medium) - No downside in the NPC NAV path

- Where: `competitor-arena.ts:282-318`.
- Evidence: minimum return for willow is 7 bps/day.
- Fix: downside/mean-reversion term; bound compounding.
- Positive regression: an NPC can lose NAV.
- Negative regression: adjustment still gated on the arena.

## NW-05 (Medium) - Two arena models

- Where: `src/farmbench/engine/competitor-arena.ts` versus `src/farmbench/runner/competitors.ts` (`advanceCompetitorArena` `:93-132`, used only by `src/farmbench/validity/competitors.ts`).
- Fix: one authority from `state.competitors`.
- Positive regression: ranking from persisted NAV.
- Negative regression: no hidden NAV exposed.

## NW-06 (Low) - No refusal path on the read-only tool

- Where: `advanced-systems.ts:2756-2900`.
- Fix: occupancy status plus enabling tool, or document read-only scope.
- Positive regression: full queue returns `FULL` and the next tool.
- Negative regression: non-full day stays `OK`.

## NW-07 (Low) - `starting_parcel_ids` unused

- Where: validated at `src/farmbench/catalog/loader.ts:739-742`; no engine reader.
- Fix: model holdings or drop the field.
- Positive regression: acreage derives from parcels.
- Negative regression: unknown parcel still fails to load.

## NW-08 (Low) - Phantom farm reservation after cancellation

- Where: `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` (`:307-328`); preserved by `competitor-arena.ts:143-146`.
- Fix: decrement on cancellation.
- Positive regression: cancelled delivery leaves no mirror.
- Negative regression: the gate still reads `state.scheduled`.

## Collisions

NW-01..NW-05 are shared root causes with the hansen, orchard and prairie reports - fix once in the arena/contractor authorities.
