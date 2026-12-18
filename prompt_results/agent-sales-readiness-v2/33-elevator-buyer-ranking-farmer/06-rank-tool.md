# Stage 6 - Rank tool

**Question:** is `rankHaulDestinations` exposed, reachable and actually used to choose the
destination?
**Verdict: BROKEN.** It is implemented and has callers, but the public rank tool cannot
be driven in its documented crop/quantity mode, and the destination it ranks is not the
destination the haul/settle path uses.

## What works

- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` exists, is
  deterministic, filters by crop scope, direct-channel certification/capacity and
  remaining receiving capacity, derives engine terms from state and catalog, and
  returns `elevatorBuyerAlternatives` sorted by net revenue.
- It has live callers: `get_elevator_matrix` (logistics.ts line 833), `haul_load`
  (1035), `settle_elevator` (1573), `sell_spot` when delivery is enforced
  (`markets-tool-sell-spot.ts` line 311) and the storage overflow advisory
  (`storage.ts` line 1976).
- `get_elevator_matrix` is registered (`logisticsToolEntries`, order 54.25, phase
  `'*'`, read-only) and returns rank, realized price, ticket lines, per-destination
  basis/premium/drying/transport/queue and remaining capacity when given a real lot.

## What is broken or missing for an AI agent

1. **The provider schema strips the tool's main arguments.** `get_elevator_matrix`'s
   provider properties are only
   `buyerId, crop_id, days, fromDay, grainLotId, inventoryLotId, limit, lineId, lot_id,
   mineralLotId, proteinLotId, seed_lot_id, sourceLotId, toDay, yearIndex, zone_id`.
   `bushels`, `quantityBu` and `dest` are absent because
   `src/farmbench/tools/registry.ts#readToolArgKeys` keeps only allow-listed or
   id-shaped keys for read tools and `READ_ARG_ALLOWLIST` does not include them.
   Seed-1 probe: `{cropId:'corn'}` -> `VALIDATION_ERROR {"bushels":0}`;
   `{cropId:'corn', bushels:1000}` -> `VALIDATION_ERROR` "must NOT have additional
   properties"; `{crop_id:'corn'}` behaves the same. Only `lotId` is usable.
2. **The tool's own parity test says those keys should exist.**
   `tests/unit/tool-schema-parity.test.ts` lists
   `get_elevator_matrix: ['bushels','quantityBu','dest']` among handler-read args; the
   live schema contradicts it (recorded here as code evidence, no test was run).
3. **The ranked destination is not the destination used for hauling.** `haul_load`
   requires a same-day booking and derives `dest` from that booking; with no booking it
   ranks, then refuses `SLOT_REQUIRED`. Seed-1 probe:
   `haul_load {lotId, fieldId, bushels:500}` -> `SLOT_REQUIRED {dest:'direct_csa',
   booked:0}`.
4. **Ranking suggests buyers that cannot be booked.** For 500 bu corn, `sell_spot`
   with `enforceDelivery:true` ranks `direct_csa` first and `scheduleHaulBooking` then
   returns `SLOT_FULL {destination:'direct_csa', capacityBu:2000, npcBookedBu:5000}`.
   `sell_spot` has no destination override (`CALLER_SPOT_OVERRIDE_ARGS` includes
   `dest`/`destination` but only echoes them in `ignoredArgs`), so the agent dead-ends.
5. **No per-buyer capacity in the rank filter.** `remainingReceivingBu` ignores the NPC
   queue (stage 1), so the ranker considers a buyer with zero bookable capacity.

## How to fix

- Give `get_elevator_matrix` a hand-written schema (or a `READ_ARG_ALLOWLIST` entry)
  with `lotId`, `cropId`/`crop`, `bushels`/`quantityBu` and `dest`.
- Make `sell_spot`/`haul_load` honour an explicit `dest` (validated against the
  ranking) instead of only echoing it.
- Filter ranked destinations by the same bookable capacity `schedule_delivery` uses
  (capacity - NPC - farm).

## Evidence

- File/symbol chain: `registry.ts#readToolArgKeys` (line 346) ->
  `READ_ARG_ALLOWLIST` (304) -> `logistics.ts#getElevatorMatrix` (789);
  `markets-tool-sell-spot.ts#sellSpotToolEntries` (124) -> `scheduleHaulBooking`
  (362).
- Seed-1 probes: schema rejection and `{bushels:0}` above; `SLOT_FULL` for
  `direct_csa`; `SLOT_REQUIRED` for an unbooked haul.
