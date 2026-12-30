# 07 — Zero-quantity residue

## Question

Does processing leave an unsellable zero-quantity lot that inflates inventory or blocks
sales?

## Contract

- `consumeInventoryQuantity` removes a lot when `take >= lot.quantity`, so a fully
  consumed source never remains at `0`.
- `processValueAddedBatch` rejects an output whose `outputKg <= 0` (`INVALID_QUANTITY`)
  and rejects a source quantity `<= 0`.
- `processHarvestLot` rejects a lot with `quantity <= 0` (`INVALID_QUANTITY`) and rejects
  a kept output with `keptUnits <= 0`.
- `gradedLotPriceCentsPerKg` returns `undefined` for a lot with `quantity <= 0` (no
  register price).

## Evidence (`--seed 1`)

Every probe scanned the inventory after mutation for lots with `!(quantity > 0)`:

| Probe | Situation | Zero-quantity lots |
|---|---|---|
| 02 | full consume + partial consume + tiny lot | 0 |
| 03 | full consume + partial capacity | 0 |
| 04 | field conversion + digestate depletion | 0 |
| 05 | partial sale + full sale | 0 |
| 07 | full day of processing + settlement | 0 |

Specific checks:

- Value-added tiny raw lot `0.0001 kg`: `process_value_added_batch` returns
  `INVALID_QUANTITY` and **does not mint** an output; the raw lot remains at its positive
  quantity (probe 02).
- Partial capacity: 300 kg source leaves a positive 160 kg remainder; never 0
  (probe 02).
- Post-harvest partial capacity: 4,500 kg source leaves 600 kg positive remainder;
  never 0 (probe 03).
- Digestate: after 25 applications the lot is removed, not left at 0 kg; a subsequent
  application returns `INVENTORY_SHORT` (probe 04).
- Full public sale removes the lot; a further sale returns `NO_SUCH_LOT` (probe 05).

## What works

- Full consumption removes the lot.
- Partial consumption leaves a positive balance.
- Sub-threshold outputs are rejected rather than minted at 0.
- Inventory never carries a zero-quantity lot in any probe.

## What is broken / missing for an AI agent

None observed in this stage.

## Verdict

**Works.**

