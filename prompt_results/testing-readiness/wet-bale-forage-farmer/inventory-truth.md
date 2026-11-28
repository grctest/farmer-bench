# Inventory truth

**Docs:** `lat.md/crop-operations.md#Hauling and storage`, `lat.md/scoring.md#NAV and outcomes`. **Source:** `engine/forage.ts:465-475,497-503,551-558`, `engine/storage-logistics.ts#consumeInventoryQuantity:481`. Evidence `S`.

## Intended behaviour

Quantity and quality must be integer-safe and conserved after a loss — no phantom bushels or fractional kg.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Spoilage quantity | `lossKg = floor(min(lot.quantityKg, held.quantity, lot.qty × rate))` (`forage.ts:465-472`) `S` | guarded |
| Combustion quantity | Floored and capped by remaining lot and held inventory (`forage.ts:497-503`) `S` | guarded |
| Depletion | `depleted` when remaining ≤ 1e-9; quality floored at 30 (`forage.ts:544-558`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
