# Stage 3 — Slot booking

**Verdict: Not functional** through the public provider tool surface. Three independent blockers: (a) the exported schemas of `schedule_delivery`, `haul_load`, and `sell_spot` omit the arguments their booking paths require; (b) the NPC arena permanently fills every receiving day, so the primary elevator destinations always return `SLOT_FULL`; (c) `sell_spot`'s `scheduleHaul:true` path is disabled at the default `standard` opening and the flag is not echoed as ignored.

## Evidence context

seed `1` (not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Gate matrix

| Gate | Result | Evidence / symbol |
|---|---|---|
| Exposed | **Fail** | `docs/reference/tools/logistics.json`: `schedule_delivery` properties have no `bushels`/`dest`; `haul_load` has `bushels`/`lot_id` but no `fieldId`/`field_id` or `dest`; `docs/reference/tools/markets.json`: `sell_spot` has no `lot_id`/`quantity`/`scheduleHaul`. Cause: `registry.ts#mutationToolArgKeys` |
| Reachable | **Fail** | `schedule_delivery` defaults `bushels` to 0 → `VALIDATION_ERROR`; `haul_load` defaults `fieldId` to `''` → `UNKNOWN_FIELD`; `sell_spot` cannot name a lot or pass the flag |
| Executed | Partial | `schedule_delivery` handler `logistics.ts:1304-1400`; `scheduleHaulBooking` `logistics.ts:593-787`; work-order binding `activateOperationWorkOrder` |
| Effective | Partial — booking capacity gate adds NPC bookings; farm reservation mirror written but not read by the gate | `logistics.ts:676-693, 1346-1379`; `withFarmSlotReservation` (300-321) |
| Observable | Partial — `SLOT_FULL` includes `booked`, `farmBookedBu`, `npcBookedBu`, `capacityBu`, `nextAvailableDay`; `OUT_OF_HOURS` names `deliverySlots` | `logistics.ts:1313-1378` |
| Settled/durable | Freight posts once behind work-order success; booking consumed once by `haul_load`; NPC slots refreshed Nightly | `logistics.ts:1146-1168, 1230-1256`; `competitor-arena.ts#elevatorSlots` |

## Complete trace

1. **`schedule_delivery` (order 53, `M/A/E`, domain `logistics`)** — handler at `logistics.ts:1304`. Reads `dest`/`destination` (default `elevator`), `deliveryDay` (default today, 1..365), `bushels`/`qty` (default 0). Requires `deliveryWithinHours(phase, deliverySlotsForDest(catalog, dest))`; else `OUT_OF_HOURS`. Capacity gate: `already = bookedDeliveryBu(state, dest, day, year)`, `npcBooked = competitorQueueBuForDay(state, day)`, `capacityBu = receivingCapacityBu(catalog, dest)`; `already + npcBooked + bushels > capacityBu` → `SLOT_FULL` with a `nextAvailableDay` searched over the next 8 days using the same predicate. On success writes a `kind: 'delivery'` scheduled item with `productId = canonicalDeliveryDest(dest)`, `rankedBuyerId = dest`, `quantity = bushels`, and mirrors the reservation into `state.competitors.elevatorSlots[].farmBookedUnits` via `withFarmSlotReservation`.
2. **`haul_load` (order 18, `M/A/E`)** — handler at `logistics.ts:952`. Requires a real `fieldId`; refuses non-`bu` lots; requires `bushels <= lot.quantity - haulReservedQuantity`; resolves the destination from the covering same-day booking's `rankedBuyerId` (1044-1068); requires `bookedDeliveryBu(dest, today) >= bushels` else `SLOT_REQUIRED`; charges freight `freightCostCents(haulDistanceKm(dest, state), truckLoads)` behind the cash check; binds a haul work order with effect `{ kind: 'haul_grain', lotId, bushels, dest }` and optionally activates it with a named machine+operator; on activation rejection returns the pre-call state with the gate's code and an `enablingTool`. On success it consumes the covering delivery booking (1146-1168) and posts the freight ledger debit `marketing`/credit `cash` (1230-1256).
3. **`sell_spot` helper path (`E`)** — `markets-tool-sell-spot.ts:288-293` computes `noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input['enforceDelivery'] !== true`, and `enforceDelivery = false` when that is true. `hasDeliveryInfrastructure` (86-100) checks `state.elevator`, `configId.includes('delivery')`, and several root/extended flags — **it does not check `configId === 'standard'`**, while `market-system.ts#deliveryEnforcementEnabled` (269-294) explicitly returns `true` for `standard`. At the default opening `enforceDelivery` is therefore `false`: the `scheduleHaul`/`truckId` branch at 342-389 is never entered, and the sale settles directly from inventory.
4. **`scheduleHaulBooking`** — the helper (no registered tool) at `logistics.ts:593` checks crop-share and haul reservations, requires a `fieldId` (falls back to `state.fields[0]?.id`), validates `deliveryDay`, checks receiving hours, then the same NPC-inclusive capacity gate, binds a truck via `haulLoadGate`, creates the haul work order, optionally activates it, and returns `DELIVERY_SCHEDULED`.
5. **Work-order activation** — `activateOperationWorkOrder` re-derives `capacityResources` from state and checks machine/implement capability; haul completion runs through `crop-completion.ts#applyCropWorkOrderCompletion` → `crop-haul.ts#applyHaulWorkOrder` (`crop-completion.ts:1799-1800`). `applyHaulWorkOrder` posts the `storage`/`cash` handling fee, mints the deterministic received lot `L-<order.id>-ELEV`, and **removes the matching delivery booking** (`crop-haul.ts:667-697`).
6. **Night / scheduler** — `competitor-arena.ts#createCompetitorSystem` (`createRun` always seeds the arena at `facade.ts:197-205`) refreshes `elevatorSlots` once per day (`advanceCompetitorArenaState:266-333`). `applyDeliveryWindowMisses` runs at Night (`market-system.ts:552`).

## Source-derived defects

- **C1 / C2 — provider schema strips booking args.** `schedule_delivery` needs `bushels` to be positive (`logistics.ts:1334-1340`) but the exported schema has no `bushels`/`destination`; `haul_load` needs `fieldId` (`logistics.ts:954-958`) and `dest` but neither is in the exported schema; `sell_spot` cannot name a lot or pass `scheduleHaul` (C2). A schema-conforming provider call cannot succeed on any of the three paths.
- **C3 — NPC saturation.** `competitor-arena.ts#elevatorSlots` sets `bookedUnits = min(5,000, 1,750 + 1,000 + 2,750 + 500) = 5,000` for every day in the rolling 7-day window. `schedule_delivery` adds that same 5,000 to each destination's own capacity: `elevator`/`spot_elevator` (5,000), `food_hub` (4,000), `direct_csa` (2,000) are always full; `coop_contract` (6,000), `processor` (8,000), `feed_mill` (6,000) have at most 1,000/3,000/1,000 bu of headroom. `nextAvailableDay` is a mirage because the daily refresh recreates each slot at 5,000 booked.
- **H2 — delivery-enforcement bypass.** At the default `standard` opening `sell_spot` sells without a booking, freight, or queue; `scheduleHaul:true`, `schedule_haul:true`, and `truckId` are read by the handler but absent from the exported schema, and when passed at dispatch they are not echoed in `ignoredArgs` (`markets-tool-sell-spot.ts:859-864`).
- **L4 — farm reservation written but not enforced.** `withFarmSlotReservation` writes `farmBookedUnits`, but the booking gate and `competitorQueueBuForDay` read only `bookedUnits`; a slot readout and the gate can disagree.
- **M1 — durability.** `applyHaulWorkOrder` writes `elevator: { tickets: tickets + 1 }` (`crop-haul.ts:684-686`), dropping `state.elevator.settlements` from any earlier settlement (see Stage 4).

## Resolved since prior audit

- The one-cent settlement reconciliation mismatch (prior F2) no longer gates this stage: haul completion and booking consumption are keyed by work-order id and consume only after work-order success.
- `NOT_AT_ELEVATOR`, `SLOT_REQUIRED`, `DELIVERY_REQUIRED`, `OUT_OF_HOURS`, `SLOT_FULL` are specific and carry enabling tools or alternatives (except the matrix quantity error, which does not).
