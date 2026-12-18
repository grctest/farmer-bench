# Stage 4 - Competitor occupancy

**Question:** does `createCompetitorSystem` change the queue or price when a rival fills
capacity?
**Verdict: BROKEN.** There is no "rival fills capacity" event: the NPC arena books
5,000 bu/day on every slot every day, which saturates the shared elevator and, because
the same 5,000 is added to each destination's own capacity, blocks most receiving keys
all year.

## What works

- `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` is a real
  `TickSystem` (`name: 'competitors'`), registered in
  `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` and always assembled when the
  competitor catalog exists (`facade.ts#createRun` writes the arena;
  `facade.ts#endPhase` and `dispatcher.ts#createSession` add the system).
- `advanceCompetitorArenaState` is deterministic and a no-op on a repeated clock
  (same year/day returns the same state), so it cannot double-count a day.
- The queue read is wired: `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay`
  sums slot `bookedUnits` for the day, and both `rankHaulDestinations` (occupancy share)
  and `schedule_delivery` / `settle_elevator` (unified queue) read it.

## What is broken or missing for an AI agent

1. **Permanent saturation.** `competitor-arena.ts#elevatorSlots` computes
   `bookedUnits = min(ELEVATOR_DAILY_CAPACITY_UNITS, sum(competitorBookedUnits))`.
   The four catalog competitors have `contractor_capacity_pct` 35 + 20 + 55 + 10 = 120,
   so `bookedUnits` is always `min(5000, 6000) = 5000` - on all seven slots, every day,
   for the whole year (`ELEVATOR_DAILY_CAPACITY_UNITS = 5_000`).
2. **The 5,000 is charged against every destination separately.** `schedule_delivery`
   adds `competitorQueueBuForDay` to each buyer's own `receivingCapacityBu`:
   `elevator` 5,000, `spot_elevator` 5,000, `coop_contract` 6,000, `food_hub` 4,000,
   `direct_csa` 2,000 (`src/farmbench/catalog/data/grain-handling/receiving.json`).
   One shared NPC queue is therefore counted seven times, and the two main elevator
   keys have zero free capacity.
3. **Consequence: the grain elevator loop is capped at 1,000 bu/day at the co-op.**
   Seed-1 probe, day 1: `schedule_delivery {dest:'elevator', bushels:1000}` and
   `{dest:'spot_elevator'}` both return `SLOT_FULL`
   (`booked:5000, farmBookedBu:0, npcBookedBu:5000, capacityBu:5000`);
   `{dest:'coop_contract', bushels:1000}` is the only one accepted (`OK`,
   `DELIVERY-1`). With 1,001 bu the co-op would also refuse.
4. **No dynamic occupancy.** `bookedUnits` depends only on catalog definitions;
   nothing the farm, the market or an event does changes it. So "a rival fills a slot"
   cannot be observed - the slot is always full.
5. **Price is untouched by occupancy.** The per-bushel quote
   (`marketPrice` + channel premium/basis) never reads competitor occupancy; only the
   queue idle cost (usually zero, see stage 5) and `deferredBu` do.
6. **`nextAvailableDay` points at a day that will be full.** On seed 1 day 1 the
   refusal says `nextAvailableDay: 8`. Slots exist only for today..+6, so
   `competitorQueueBuForDay(day 8)` is 0 during the search; when day 8 arrives the arena
   regenerates a 5,000-bu slot for it and booking fails again
   (`competitor-arena.ts#elevatorSlots` called daily from
   `advanceCompetitorArenaState`).

## How to fix

- Model NPC occupancy once on the shared market (one 5,000-bu queue), not per buyer;
  subtract it once in a shared receiving authority.
- Do not map `contractor_capacity_pct` 1:1 onto elevator units. Either scale it to a
  fraction of the shared day (e.g. total ≤ 60%) or keep contractor capacity on the
  contractor pool where its name belongs.
- Make `nextAvailableDay` project the arena forward (regenerate slots for candidate
  days) instead of reading an unrefreshed window.

## Evidence

- File/symbol: `competitor-arena.ts#elevatorSlots`, `#competitorBookedUnits`,
  `#advanceCompetitorArenaState`; `logistics.ts#competitorQueueBuForDay`,
  `#schedule_delivery`; catalog
  `src/farmbench/catalog/data/competitors/competitors.json` (35/20/55/10) and
  `receiving.json` (5,000/5,000/6,000/8,000/6,000/4,000/2,000).
- Seed-1 probe, day 1: slot `SLOT-0-001` `{capacityUnits:5000, bookedUnits:5000,
  farmBookedUnits:0, ownerId:'npc-hansen'}`; delivery probes as above.
