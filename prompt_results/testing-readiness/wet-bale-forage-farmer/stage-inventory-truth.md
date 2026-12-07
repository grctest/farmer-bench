# Stage: inventory truth

Design intent: quantity and quality must be integer-safe and conserved after the loss.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | forage lots and inventory lots. |
| Reachable | Yes | Night pass. |
| Executed | Yes | loss applied via `consumeInventoryQuantity` (`src/farmbench/engine/forage.ts:727-729`). |
| Effective | Yes | integer floor bounds both trackedKg and lossKg (`:716-726`). |
| Observable/recoverable | Yes | lot and inventory views. |
| Settled/durable | Yes | lot quantity set to remaining (`:730`). |
| Repeatable/economical | Yes | per-night. |

## Per-stage trace

- **Arithmetic:** `trackedKg = min(max(0, lot.quantityKg), max(0, held.quantity))`; `lossKg = floor(trackedKg * rate)` (`:716-726`). This normalises a desynced lot down to the real inventory.
- **Inventory mutation:** `consumeInventoryQuantity(inventory, held.id, lossKg)` (`:728`).
- **Ledger:** ordinary spoilage posts no `losses`/`inventory` entry; only combustion does. NAV reads `state.inventory` values so it falls correctly, but the ledger `inventory` account is not reduced by spoilage (F-L2).
- **Moisture threshold:** Night uses `> 22` (`:712`), the crop-quality analog uses `>= 22` (`src/farmbench/engine/crop-quality.ts:1339`) (F-L3).
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight`.
- **Evidence class:** source-verified.

## Notes

Quantity is conserved between the forage lot and its inventory lot in the normal path. The ledger divergence is bookkeeping-only.
