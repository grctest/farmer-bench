# Findings and fixes - npc-hansen

Source-only audit of the current tree. No source, test, catalog, config or `lat.md` file was modified. Every finding names the exact symbol and a proposed positive and negative regression scenario.

## NH-01 (High) - NPC contractor capacity is display-only

- Where: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (`:226-260`), called only from `src/farmbench/tools/registry/advanced-systems.ts:2795-2804` inside the read-only `get_competitors`; the real booking path is `src/farmbench/tools/registry/machinery/hire-contractor.ts` (`hireContractorToolEntry` at `:190-201`) through `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct` (`:440-450`).
- Evidence: `hire_contractor` never reads `state.competitors`; its capacity context is `{bookedCrewDays, contractorScore}` (`hire-contractor.ts:140-146`). The 35% hansen share therefore changes only the number printed by a read tool.
- Impact: the advertised "one shared contractor-capacity pool" is not shared at the point of booking; an agent reading `get_competitors` is told the farm has ~45% of the contractor pool while `hire_contractor` prices and books from a pool that ignores the NPCs entirely.
- Fix: make `contractor-capacity.ts` consume the arena share (normalised NPC pool + farm share) as its pool input, or delete the share from `get_competitors` so the readout cannot overstate competition.
- Positive regression: with hansen present, `hire_contractor` remaining capacity is lower than with the arena removed; the farm can still book when capacity allows.
- Negative regression: a run with no competitor catalog books exactly as today (bit-identical).

## NH-02 (High) - Shared-market clearing is display-only

- Where: `src/farmbench/runner/competitors.ts#clearSharedMarket` (`:165-211`), called only from `advanced-systems.ts:2817-2822`.
- Evidence: no sale handler consumes `SharedMarketClearing`; sale prices come from `marketPrice` and channel terms (`src/farmbench/engine/markets.ts:780-860`, `src/farmbench/tools/registry/market-channels.ts:1015-1045`). The NPC-driven `localBasisCents` never reaches a settlement.
- Impact: the "NPC-shared market clearing price" shown to the agent has no economic consequence; NPC supply cannot move the price the farm is paid.
- Fix: feed the clearing price/basis into the market price used by sale settlement (one authority), or label the readout explicitly as advisory.
- Positive regression: doubling NPC supply lowers the farm's quoted local price.
- Negative regression: with no arena, prices are unchanged.

## NH-03 (High) - Elevator saturation and cosmetic per-slot attribution

- Where: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (`:110-150`); consumers `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (`:290-298`), `scheduleHaulBooking` (`:687-700`), `schedule_delivery` (`:1355-1390`).
- Evidence: hansen 35% + orchard 20% + prairie 55% + willow 10% = 120% of 5,000 bu, capped at `ELEVATOR_DAILY_CAPACITY_UNITS` (`:22-23`, `:121-124`), so every slot is 5,000/5,000. The elevator receiving band is also 5,000 bu/day (`src/farmbench/catalog/data/grain-handling/receiving.json:4-14`). The `ownerId` on each slot is round-robin (`:135-147`) and contradicts `bookedUnitsByOwner` (`:219-235`).
- Impact: within the rolling 7-day window no farm delivery can be scheduled (`SLOT_FULL`), and hansen cannot be distinguished from the other NPCs. Removing hansen would drop the aggregate to 4,250; removing orchard or willow would leave it at 5,000, because the cap already saturates.
- Fix: normalise the NPC shares to a single published pool (or give each competitor a separate receiving key), attribute units per owner truthfully, and publish the marginal occupancy of each NPC.
- Positive regression: the four NPCs leave some bookable capacity; removing hansen frees 1,750 bu.
- Negative regression: farm reservations still count and no day exceeds capacity.

## NH-04 (Medium) - NPC NAV has no downside path

- Where: `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` (`:282-318`).
- Evidence: `returnBps = daily + customWorkBps + capacityBps + phaseNoise`; for hansen the minimum is 2 + 7 + 12 - 2 = 19 bps. NAV compounds every day with no loss.
- Impact: relative-NAV pressure is monotonic and insensitive to farm skill; over 365 days hansen's NAV grows ~2x (e^0.007), prairie ~3.5x.
- Fix: add a downside/mean-reversion term tied to behaviour and market conditions, and bound compounding.
- Positive regression: an NPC can lose NAV in a bad week.
- Negative regression: the arena adjustment still applies only when an arena exists.

## NH-05 (Medium) - Two arena models

- Where: engine `src/farmbench/engine/competitor-arena.ts` versus runner `src/farmbench/runner/competitors.ts` (`advanceCompetitorArena` `:93-132`, used only by `src/farmbench/validity/competitors.ts`).
- Evidence: the runner model applies `priceStrengthPct` volatility; the engine model applies capacity/custom-work formulas. `get_competitors` builds a runner arena from persisted rows (`advanced-systems.ts:2771-2794`) and then ranks/clears with the runner functions, while NAV rows come from the engine arena.
- Impact: the ranking and clearing are computed from a different return model than the NAV they compare.
- Fix: one authority - derive the display from `state.competitors`.
- Positive regression: ranks come from persisted NAV.
- Negative regression: no hidden NAV is exposed.

## NH-06 (Low) - No refusal path on the read-only competitor tool

- Where: `advanced-systems.ts:2756-2900`.
- Fix: add an explicit occupancy status/warning with the enabling tool, or document read-only scope.
- Positive regression: a full queue returns a `FULL` status and the next enabling tool.
- Negative regression: a non-full day stays `OK`.

## NH-07 (Low) - `starting_parcel_ids` unused

- Where: `src/farmbench/catalog/loader.ts:739-742` validates it; no engine reader.
- Fix: model NPC holdings from the parcels or remove the field.
- Positive regression: NPC acreage derives from its parcels.
- Negative regression: an unknown parcel still fails to load.

## NH-08 (Low) - Phantom farm reservation after cancellation

- Where: `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` (`:307-328`) is the only writer; `src/farmbench/engine/competitor-arena.ts:143-146` preserves the value across refreshes.
- Fix: decrement `farmBookedUnits` in the cancellation path.
- Positive regression: a cancelled delivery leaves no mirror.
- Negative regression: the booking gate still reads `state.scheduled`.

## Collisions

NH-01, NH-02, NH-03, NH-04 and NH-05 are the same shared root causes in the npc-orchard, npc-prairie and npc-willow audits - fix once in the arena and contractor authorities, not per report.
