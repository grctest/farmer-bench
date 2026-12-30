# Stage 4 — Inventory, delivery and lot creation

## Scope

Verify `mintOrderedSeedLot` creates a uniquely identified seed lot on delivery with
persisted quantity, crop identity and price; that `inputOrdersInTransitCents` reconciles
cash; that a rejected or cancelled order (`cancelInputOrder`) rolls back without minting
inventory; and that the lot carries a crop identity a plant order checks.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Lot minted at order | PASS | `placeInputOrder` calls `mintOrderedSeedLot(inventoryLotId, clock, options)` for `category === 'seed'`, stores `seedLot` on the scheduled item (line 866) |
| Lot unique id | PASS | `inventoryLotId = L-${orderId}`, `orderId = PO-${ledger.postings.length+1}`, `lotKey = orderId` |
| Crop identity on lot | PASS | `lot.productId` is the ordered SKU id (`seed-cut_flowers`, `plug-cut_flowers`, …) — carried on the scheduled item and copied into inventory |
| Delivery → inventory | PASS | `deliverDueInputOrders` (line 1049) requires `inventoryLotId`, `productId`, `quantity`, `unit`, posts an `inventory` debit / `prepaid_expenses` credit, pushes one lot, removes the schedule row |
| Transit reconciliation | PASS | `inputOrdersInTransitCents` (line 1141) sums scheduled `input_delivery` amounts; matches the prepaid liability for those orders |
| Double-delivery guard | PASS | throws if a lot with the same id already exists / scheduled item incomplete |
| Cancel rollback | PASS | `cancelInputOrder` (line 400) rejects unknown/non-input kinds, refunds cash minus restocking fee, credits prepaid, removes the schedule item, never mints inventory |
| Cancel seed fee | PASS (seed) / **FAIL (plug)** | fee computed only when `isSeedProductId(order.productId)`; plugs are excluded (FLW-04) |
| Late delivery notice | PASS | `INPUT_DELIVERY_LATE` notice when `daysLate > 0` |
| Lot carries price/value | PASS | `lot.valueCents = order.amountCents` (the settled order total) |
| Partial fill | PASS | `quantity = fulfillable`, `amountCents = costCents` for that fill |

## Trace

1. Order creates `ScheduledItemState { kind: 'input_delivery', productId, quantity, unit,
   amountCents, inventoryLotId, seedLot, ... }` in `placeInputOrder` (line ~885).
2. Morning tick: `src/farmbench/engine/market-system.ts:1008` → `deliverDueInputOrders`
   filters all due `input_delivery` items (due on or before today).
3. Posts `inventory` debit / `prepaid_expenses` credit; appends
   `InventoryLotState { id, productId, quantity, unit, valueCents, seedLot }`.
4. `src/farmbench/tools/registry-work-order-planting.ts` seed gate
   (`requireSeedInventoryForPlantOrder`, `seedLotsForPlantOrder`) filters `state.inventory`
   by `productId === seed-${cropId}` (or `seed-${cropId}::<variety>`).
5. `cancelInputOrder` for a pending seed order refunds cash minus the seed restocking fee
   and removes the schedule item — inventory is untouched because it was never minted.
6. `seedLot` quality (`germinationPct`, `vigor`, `purity`, `storageCondition`,
   `harvestYear`, `traitLicensed`, `germTestYearIndex/Day`) is persisted into the lot and
   read at planting (`registry-work-order-planting.ts` lines 1214-1278).

## Findings

- **FLW-01** (Critical) — a `plug-cut_flowers` lot lands in inventory with
  `productId: plug-cut_flowers`, but the plant-order gate only matches `seed-cut_flowers`;
  it can never be consumed by a plant order.
- **FLW-04** (Critical) — a cancelled plug order refunds in full even though the order
  output reported a deposit share, because `cancelInputOrder` uses `isSeedProductId`.
- **FLW-05** (Critical, cross-stage) — an explicit `seedLotId` bypasses the `productId`
  check in `seedLotsForPlantOrder` (line 1391: `if (request.seedLotId !== undefined) return
  lot.id === request.seedLotId`). Combined with the zoned planting path (no identity check
  at order time), a wrong-crop lot can be consumed.

## Fixes

- Extend `seedLotsForPlantOrder` (`src/farmbench/engine/input-market.ts:1387`) so a named
  `seedLotId` is still required to carry `seed-${cropId}` or `plug-${cropId}` before it can
  satisfy the gate.
- Add `productId.startsWith('plug-')` to `isSeedProductId` so cancel fees match deposits.
- Persist a `cropId` field on the seed lot (or derive it from the SKU) and expose it in
  inventory reads so the agent can verify identity before a plant order.

## Regression scenarios

- Positive: ordering 45,000 `seed-cut_flowers`, advancing the morning tick, and planting
  `cut_flowers` consumes exactly 45,000 seeds and posts one seed expense.
- Negative: cancelling the order before the tick refunds cash (minus fee) and leaves no
  `L-*` lot; a second delivery of the same `inventoryLotId` throws instead of duplicating.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Partially functional** (seed lots complete; plug lots stranded; explicit-lot identity gap)
