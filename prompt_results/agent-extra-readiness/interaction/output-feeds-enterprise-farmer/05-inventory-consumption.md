# Stage 5 — Inventory consumption

## Question

Does `consumeInventoryQuantity` decrement a real balance exactly once and reject over-consumption?

## Intended contract (docs)

`lat.md/crop-operations.md#Value-added processing` names `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` as the single settlement-path decrement. `lat.md/invariants.md#Invariant hub` says every lot quantity is swept as a non-negative safe integer; `lat.md/scoring.md#NAV and outcomes` reads lot value into NAV.

## What works

- Live caller chain: `consumeInventoryQuantity` is imported and called by `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:413`, `src/farmbench/engine/forage.ts:343`, and `src/farmbench/tools/registry/markets-specialty.ts:920,952`. It is the actual decrement on the processing and specialty-sale paths, not a dead helper.
- `--seed 1` direct probe (`probe-loop.ts#inventoryConsumption`): consuming 10 of 10 kg from `L-TEST` returned one lot with `quantity 0`, `valueCents 0`; over-consuming 11 throws `RangeError: settlement quantity 11 exceeds lot L-TEST quantity 10`; an unknown lot throws `RangeError: inventory lot does not exist: L-NOPE`. Non-finite and non-positive quantities are also rejected (`storage-logistics.ts:313-315`). Value is pro-rated correctly on partial draws (`Math.round(lot.valueCents * take / lot.quantity)`).
- The same function is used in the live value-added probe: the 100 kg milk lot went to quantity 0 and value 0 after processing, so there is no hidden duplicate balance.

## What is broken or missing for an AI agent

- **Full consumption leaves a zero-quantity lot instead of removing it.** `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:304-335` (lines 204-235 when the probe ran; body unchanged after a concurrent 14:07 edit) maps the lot to `{...candidate, quantity: candidate.quantity - take, valueCents: max(0, ...)}` when `take >= lot.quantity`. It never filters the lot. The probe's `fullConsume` result is `[{id:'L-TEST', quantity:0, valueCents:0}]`, and the value-added probe showed two zero-qty rows after process + sale.
- The invariant only sweeps for non-negativity (`src/farmbench/engine/state/invariants.ts:892-895`), so the phantom row passes every tick. `src/farmbench/engine/zone-observability.ts#lotNavLines:261-289` includes it in the NAV line list with value 0, and `get_inventory` returns it to the agent as if it were stock.
- There is no `consumeInventoryQuantity` tool: an agent cannot call the primitive directly, only through the processing/forage/specialty-sale tools, so it cannot clean up phantom lots through the public surface.

## Fix

1. In `consumeInventoryQuantity`, when `take >= lot.quantity` return `inventory.filter(candidate => candidate.id !== lotId)` (with the pro-rated value still consumed) so a settled lot leaves no row.
2. Keep the over-draw `RangeError` but add an agent-visible `quantity > 0` filter option in `get_inventory` and in `lotNavLines`, so legacy zero-qty rows cannot confuse orientation.
3. Update `tests/unit/engine/value-added-processing.test.ts:76-78`, which currently asserts `expect(sourceLot.quantity).toBe(0)`, to assert the lot is absent.

## Evidence citations

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:304-335`; `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:413`; `src/farmbench/engine/forage.ts:343`; `src/farmbench/tools/registry/markets-specialty.ts:920,952`; `src/farmbench/engine/state/invariants.ts:892-895`; `src/farmbench/engine/zone-observability.ts#lotNavLines:261`; `--seed 1` probe fields `inventoryConsumption.fullConsume`, `.overConsume`, `.unknownLot`, `valueAdded.zeroQuantityLotsAfterSale`.
