# Stage 3 - Capacity in bunches and the entry gate

**Verdict: Partially functional.** The `hold_flowers` gate is correct and in
bunches, but harvest bypasses capacity entirely and a partially full cooler
cannot accept a partial lot.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Load in bunches | `flowerCoolerLoadBunches` sums `lot.quantity` for flower lots with matching `storageStructureId` - `infrastructure-assets.ts:375-389` (source-verified) |
| Remaining capacity | `flowerCoolerCapacityGate` computes `capacity - held`, refuses non-integer/non-positive/over-capacity with `COOLER_FULL` - `infrastructure-assets.ts:480-522` (source-verified) |
| Live caller | `holdFlowers` calls the gate - `src/farmbench/tools/registry/storage.ts:1326-1336` (source-verified) |
| Caller cannot forge quantity | Caller supplies only `lotId`; quantity comes from state - `storage.ts:1288-1289` (source-verified) |
| Invariant | Occupancy of lots with `storageStructureId` checked against `structure.capacity` - `src/farmbench/engine/state/invariants.ts:804-823` (source-verified) |
| **Bypass** | Harvest requires only `flowerCoolingGate` (existence) and stamps cooler setpoints, but `harvestToInventory` is never given `storageStructureId` - `src/farmbench/engine/crop-completion.ts:1445-1550` (source-verified) |
| **No partial accept** | A whole lot larger than remaining capacity is refused, not split - `infrastructure-assets.ts:495-513` (source-verified) |

## Trace

`manage_storage` action `hold_flowers` -> `holdFlowers` -> `flowerCoolingGate` ->
`flowerCoolerCapacityGate` -> writes `storageStructureId`. Harvest instead goes
`crop-completion` -> `flowerCoolingGate` -> `harvestToInventory` with setpoints but
no structure binding. Because the lot has no `storageStructureId`, it does not count
against the 2,400-bunch capacity and `flowerLotHoldingFailed` treats it as unheld.
