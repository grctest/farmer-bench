# Stage: inventory truth

Design intent: the prompt asks that quantity and quality stay integer-safe and conserved after the loss.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_forage` status and inventory reads expose lot/inventory quantities. |
| Reachable | Yes | Night passes run for every stored lot. |
| Executed | Yes | `consumeInventoryQuantity` is the single write for both spoilage and combustion (`src/farmbench/engine/forage.ts:727-729`, `:759-761`). |
| Effective | Yes | inventory quantity and value are reduced together (`src/farmbench/engine/storage-logistics.ts:902-917`). |
| Observable/recoverable | Yes | `depleted` lots are pruned from both the inventory and the forage record (`forage.ts:811`, `:867`). |
| Settled/durable | Yes | lot and inventory are returned in the same next state (`:856-873`). |
| Repeatable/economical | Partial | per-day flooring drops sub-unit losses (F-M2). |

## Per-stage trace

- **Clamp:** `trackedKg` is bounded by both the lot record and the held inventory quantity (`:716-719`), so a provenance drift cannot consume more than the lot holds.
- **Integer loss:** `lossKg` is floored twice (`:720-726`); `remainingKg` can be fractional when the inventory lot is fractional.
- **Conservation:** `consumeInventoryQuantity` throws on a missing lot or an over-draw and otherwise subtracts exactly `lossKg` (`storage-logistics.ts:885-901`).
- **Invariants:** `assertForageState` validates the seam (`lat.md/crops.md#Forage enterprise`).
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- **Evidence class:** source-verified.

## Notes

Quantity is conserved (lot = inventory minus loss). Value is conserved for the physical loss but not for quality decay (the lot `qualityPct` falls while the inventory value stays), and the spoilage does not reach the ledger (F-M1). Small lots never lose because of the floor (F-M2).
