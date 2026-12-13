# Stage 3 — Capacity in bunches and the entry gate

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Capacity unit | cooler capacity is 2,400 **bunches** (`bunchCapacity`, `capacityUnit: FLOWER_SALE_UNIT`) | `src/farmbench/engine/infrastructure-assets.ts:372-382`, `:627-643` | source-verified |
| Load counter | `flowerCoolerLoadBunches` sums held bunch lots for that structure id | `src/farmbench/engine/infrastructure-assets.ts:401-415` | source-verified |
| Capacity gate | `flowerCoolerCapacityGate(state, requestedBunches, structureId)` reports capacity, held, remaining and accepted, or `COOLER_FULL` with the numbers | `src/farmbench/engine/infrastructure-assets.ts:483-548` | source-verified |
| Entry gate | `holdFlowers` calls `flowerCoolingGate` then the capacity gate; refuses a full cooler with `COOLER_FULL` and a non-serviceable one with `COOLING_REQUIRED` | `src/farmbench/tools/registry/storage.ts:1785-1799` | source-verified |
| Partial capacity | only the requested lot quantity is checked against remaining capacity; a lot larger than the remainder is refused (not partially accepted) | `src/farmbench/engine/infrastructure-assets.ts:519-539` | source-verified |
| Caller cannot forge quantity | the quantity is `lot.quantity` from inventory; a nonexistent lot is `VALIDATION_ERROR`, a non-flower/ non-bunch lot `NON_ORNAMENTAL_LOT`, a non-positive lot `INVALID_QUANTITY` | `src/farmbench/tools/registry/storage.ts:1758-1784` | source-verified |
| Already held | re-holding the same lot in the same structure skips a second capacity charge | `src/farmbench/tools/registry/storage.ts:1794-1802` | source-verified |
| Next-step notice | a full/non-serviceable cooler raises a specific alert with an enabling tool (`sell_product`, `hold_flowers`, `build_structure`/`repair_structure`) | `src/farmbench/engine/observe-alerts.ts:2448-2490` | source-verified |
| No silent discard | a refused hold returns the original state; no bunches are removed | `src/farmbench/tools/registry/storage.ts:1796-1799` | source-verified |
| Grain entry logic not reused | `hold_flowers` never calls `binEntryAllowed`/grain-moisture logic; its gate is cooler service + bunch capacity | `src/farmbench/tools/registry/storage.ts:1751-1875` | source-verified |

## Trace

`manage_storage action=hold_flowers lotId=<bunch lot>` → lot exists, is ornamental in bunch units and positive → `flowerCoolingGate` (structure exists and serviceable) → `flowerCoolerCapacityGate` over the bunch count → writes `storageStructureId` and `storageQuality` holding setpoints on the lot. The returned data publishes capacity, held, remaining, temp/RH and `holdingSource: 'cooler'`. The gate is non-destructive and names the next tool.
