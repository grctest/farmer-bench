# Stage 2 — Canonical destination

## Scope

`canonicalDeliveryDest` binds each ranked buyer to one receiving key so bookings cannot be split
across aliases.

## Verdict

**Functional (source-verified), with one low-severity arena stamping gap (FM-06).**

- `CANONICAL_DELIVERY_DEST` is built from `receiving.json`'s `buyer_id → receiving_key` map
  (`src/farmbench/tools/registry/logistics.ts:242-246`); for `feed_mill` the mapping is the
  identity `feed_mill → feed_mill`, so there is no alias to split.
- `canonicalDeliveryDest` (`line 249`) is applied at booking (`schedule_delivery`, line 1381),
  booking read (`bookedDeliveryBu`, lines 579-595), booking capacity gate (lines 1419-1421), haul
  booking coverage (`haul_load`, lines 1120-1190) and settlement replay
  (`settle_elevator`, lines 1640-1660, via `lot.buyerId`).
- `scheduleHaulBooking` (the advisory helper used by `sell_spot scheduleHaul`) calls
  `withFarmSlotReservation` without passing `dest` (`lines 822-827`), so a non-shared-elevator
  booking made through that helper is stamped onto the shared elevator arena slot (FM-06).
  `feed_mill` is not reachable through `sell_spot`, so today this is an adjacent canonical-key
  leak rather than a feed-mill execution defect.

## Evidence matrix

| Item | Evidence |
|---|---|
| Public tool | `schedule_delivery`, `haul_load`, `settle_elevator`, `get_elevator_matrix` |
| Handler | `schedule_delivery` invoke (`logistics.ts:1371`); `haul_load` invoke (`logistics.ts:1019`); `settle_elevator` invoke (`logistics.ts:1486`) |
| Mutation | booking row `productId = canonicalDeliveryDest(dest)`; haul receipt lot `buyerId = effectData.dest` (`src/farmbench/engine/crop-haul.ts:672`); settlement record persisted under `ticketId` |
| Night caller | `applyDeliveryWindowMisses` (`market-system.ts:1049`) uses `rankedBuyerId ?? productId` so a feed-mill miss lowers `feed_mill` standing |
| Observation | `get_elevator_matrix.remainingCapacityBu` reads `remainingReceivingBu(state, buyerId)`, which canonicalises the key |
| Ledger effect | none at binding layer |
| Exact source symbol | `canonicalDeliveryDest` (`src/farmbench/tools/registry/logistics.ts:249`) |
| Evidence class | `source-verified` |

## End-to-end trace

1. `receiving.json` maps `feed_mill → feed_mill` (`line 26-28`); `CANONICAL_DELIVERY_DEST` is
   derived from it; `canonicalDeliveryDest('feed_mill')` returns `'feed_mill'`.
2. `schedule_delivery` stores `productId: dest` (canonical) in the `delivery` scheduled row
   (`lines 1458-1468`).
3. `bookedDeliveryBu` canonicalises the lookup key (`lines 579-595`), so a booking cannot hide
   under an alternative spelling of the same key.
4. `haul_load` finds the covering same-day booking regardless of buyer id, resolves
   `bookedBuyerId` from `rankedBuyerId` (absent on scheduled rows) or the productId/channel
   join, and uses the canonical dest when consuming the row (`lines 1128-1260`).
5. On completion, `applyHaulWorkOrder` stores `buyerId: effectData.dest` on the received lot
   (`crop-haul.ts:672`).
6. `settle_elevator` reads `lot.buyerId` as `dest` when the caller does not pass one
   (`logistics.ts:1644-1652`), so the settlement buyer is the canonical receiving key.

## Assessment

- **Executed:** a single canonical key (`feed_mill`) carries the booking, haul receipt and
  settlement buyer; no alias-splitting path exists for this entity.
- **Residual:** FM-06's unspecified `dest` in the advisory helper, and the fact that the received
  lot's `storageStructureId` is always `'elevator'` (`crop-haul.ts:587`) while the buyer stays in
  `buyerId`. The latter is consistent with `settle_elevator`'s `storageStructureId === 'elevator'`
  requirement and is not split across aliases.
