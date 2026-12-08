# NPC competitor `npc-hansen` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-01-npc-hansen.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

Original verdict: **Fully functional technically; economic result not established.**

-> Enhanced verdict: **Partially functional** - the NPC is a live, deterministic, priced arena member, but the shared-elevator read paths and the booking gate disagree: the arena books the shared elevator to 100% of capacity every day, while `get_elevator_matrix` and `rankHaulDestinations` still advertise free capacity, so same-day spot bookings are refused after being offered (NEW-01).

Catalog row (`src/farmbench/catalog/data/competitors/competitors.json:5-17`): `npc-hansen`, "Hansen Family Farm", 640 acres, starting NAV 420,000,000c, crops corn/soybean/winter_wheat, crew 3, 6 machines, contractor capacity 35%, `conservative`.

The arena is real, not a decorative list: `createCompetitorSystem` is assembled into the run's systems (`src/farmbench/engine/facade.ts:315-318`, `src/farmbench/runner/dispatcher.ts:418-422`), `advanceCompetitorArenaState` runs each tick, `competitorArenaSummary` is spread into `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts:2462, 2512`), and `competitorQueueBuForDay` feeds elevator scheduling (`src/farmbench/tools/registry/logistics.ts:289`, used at `:479, :570, :685, :1311, :1321`).

**Enhancement pass:** confirmed/corrected/invalidated/new = 1/0/0/2. Source-only re-verification; runtime not re-probed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above, distinct id and behaviour; `starting_parcel_ids` is loader-validated but never consumed (see verification) |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` (`src/farmbench/engine/competitor-arena.ts:57-79`) seeds NAV, cash and standing; booked units come from `competitorBookedUnits` (`:34-38`), not from this helper |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` (`:259-327`) called by the `competitors` tick system (`:172-178`) |
| 4 | Capacity priced | Fully functional | `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` (`:26`); `competitorBookedUnits` (`:34`) and `bookedUnitsForContractorPct` (`:28`) derive booked units from `contractorCapacityPct` |
| 5 | Elevator contention | Partially functional (NEW-01) | `competitorQueueBuForDay` (`src/farmbench/tools/registry/logistics.ts:289-297`) reserves NPC bushels against the daily cap at booking (`:684-701`), but the arena books 5,000/5,000 bu per slot, saturating spot_elevator |
| 6 | Redaction | Partially functional (CP-N1) | `get_competitors` description states no hidden NAV or sale price (`src/farmbench/tools/registry/advanced-systems.ts:2423-2424`), yet rows carry absolute `navCents`/`cashCents` (`publicCompetitorRows`, `src/farmbench/engine/competitor-arena.ts:181-185`) |
| 7 | Reachability | Fully functional | `get_competitors` is registered in `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:2554-2577`) and reports the queue and enabling state |
| 8 | Scoring effect | Fully functional | `npcCapacityNavAdjustmentCents` is gated on `state.competitors` and applied in `scoreFarmRun` (`src/farmbench/engine/scoring.ts:987-1015, 1054-1079`); `relativeNavRanking` is computed beside the farm (`src/farmbench/runner/competitors.ts:276-310`); absent arena is bit-identical |
| 9 | Profit/invariants | Not established | NPC pressure changes farm economics; the magnitude needs a seeded run |

## Findings

- CP-N1 (Low) - the tool row discloses absolute `navCents` and `cashCents` for each NPC while the description says no hidden NAV is exposed; `relativeNavRows` already gives the standings, so the absolute fields are redundant if only relative rank is intended. Re-verified: `src/farmbench/engine/competitor-arena.ts:181-185` returns the full `NpcCompetitorState` (including `navCents`, `cashCents`), and `src/farmbench/tools/registry/advanced-systems.ts:2451-2452, 2513` puts them in the tool result. Not material for gameplay, but the description and payload disagree.

### NEW-01 (Medium, source-verified) - NPC bookings saturate the shared elevator while read paths advertise free capacity

- Where: `src/farmbench/engine/competitor-arena.ts:117-124` sums every catalog competitor's `competitorBookedUnits` and caps at `ELEVATOR_DAILY_CAPACITY_UNITS = 5_000` (`:22-31`); the four catalog rows are 35+20+55+10 = 120%, i.e. 6,000 bu, capped to 5,000 per slot. `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (`:289-297`) returns that 5,000 for every day in the rolling 7-day window, and the booking gate refuses when `booked + npcBooked + bushels > capacityBu` (`:684-701`). `spot_elevator` capacity is 5,000 bu/day (`src/farmbench/catalog/data/grain-handling/receiving.json:11-14`).
- Why: with the arena live (installed at run open), a same-day `sell_spot` with `scheduleHaul:true` can never book spot_elevator (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:338-366`), and food_hub (4,000) / direct_csa (2,000) are also always full. `haul_load` requires a same-day delivery booking covering the bushels (`src/farmbench/tools/registry/logistics.ts:943-944`), so the blocked booking is the front door to elevator settlement; the agent must schedule 7-8 days ahead or use a higher-capacity receiver. Yet `remainingReceivingBu` (`logistics.ts:153-168`) ignores NPC occupancy, so `rankHaulDestinations` (`:486`) offers those buyers and `get_elevator_matrix` reports `remainingCapacityBu: 5000` beside `npcBookedBu: 5000` in the same payload (`:893-904, 920-925`). The `SLOT_FULL` refusal is specific, but it contradicts the offer that preceded it.
- Fix: subtract the NPC queue from `remainingReceivingBu`/`receivingDestinationCapacities` (and therefore from `rankHaulDestinations`) so every read path matches the booking gate; separately decide whether 120% aggregate NPC contractor capacity should really consume the entire shared elevator or be calibrated below 100% (product decision, `competitors.json`).
- Positive regression: on a fully booked day the matrix shows 0 free bu and no destination is ranked that the booking gate would refuse.
- Negative regression: on an uncongested day (no arena or a smaller NPC total) capacity is unchanged and bookings still succeed; farm reservations are still preserved across the slot refresh.
- Collision: the same shared gate is audited by the other three competitor entities; the read-path fix belongs in `logistics.ts`, not per NPC.

### NEW-02 (Low, source-verified) - Per-slot owner attribution disagrees with the slot's booked units

- Where: `src/farmbench/engine/competitor-arena.ts:129-148` assigns one `ownerId` per slot by index rotation (`ownerBookedUnits[index % ownerBookedUnits.length]`) while `bookedUnits` on every slot is the aggregate of all owners (`:121-124`). `competitorArenaSummary` then reports per-owner shares summing to the 6,000 declared units (`:212-228`) while `elevatorBookedUnits` sums the capped 5,000 x 7 slots (`:246-253`).
- Why: the slot payload tells an agent that one named NPC owns a slot booked to 5,000 bu, though that NPC books 1,750 bu and all four share the cap; the two published totals (6,000 vs 35,000) are not comparable. This is display/state drift, not a settlement defect.
- Fix: either allocate booked units per owner (and cap per owner) or drop `ownerId` from the slot and publish the aggregate only; make `competitorArenaSummary` use one basis.
- Positive regression: `bookedUnitsByOwner` sums to `elevatorBookedUnits`.
- Negative regression: the booking gate still caps farm + NPC at `capacityUnits`.

Method: [verification.md](verification.md).
