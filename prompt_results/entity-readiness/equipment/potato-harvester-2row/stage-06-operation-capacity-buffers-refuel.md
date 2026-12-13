# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Partial**, with finding **HARV-02** (full-store preflight is bushel-only and skips potato).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `harvest_field` / `start_work_order`; `refuel`/`refuel_machine`. |
| Buffer | The harvested potato lot plus storage. `harvestToInventory` mints the lot (`src/farmbench/engine/harvest.ts:811-880`); `storageCapacityAvailable` and `rootOccupancyCwt` price root storage (`storage-logistics.ts:261`; `tools/registry/storage.ts:459`, `:763`, `:3005`). |
| Harvest preflight | `BIN_FULL` check in `crop-completion-harvest.ts:448-500`: computes `expectedLotBushels` only when `stand.yieldUnit === 'bu'` or an oilseed bushel weight exists, and sums only structures with `capacityUnit === 'bu'`. Potato is cwt, so `expectedLotBushels` is null and the check is skipped. |
| Full-store block | The BIN_FULL path re-queues the order with the stand intact and names `sell_grain` / `build_structure`. It cannot fire for a cwt potato lot or a cwt root store. |
| Fuel | 120¢/L + 15¢ delivery, 5%/2% bulk tiers, 5 L reserve at activation and work; dry tank pauses (`machinery-system.ts:598-608`). |
| Rate scaling | `machineWorkRateFactor` × attachment condition × `(1 − slip)`. |
| Capacity | 2 ac/h catalog literal (`registry-work-orders.ts:950-995`). |
| Partial field | Acreage-exact progress (`work-orders.ts:1142-1186`). |
| Persisted state | Inventory lots, root store occupancy, order coverage, machine fuel. |
| Observation | Harvest summary, storage status, low-fuel notices. |
| Ledger / NAV | Lot mint at settlement; diesel posts fuel/inventory. |
| Evidence class | source-verified. |

## Assessment

The lift yields a real lot and diesel follows the published rules, but the storage preflight does not cover this crop. A potato lot is denominated in cwt, so the bushel-only check is skipped even when every root store is full; the lift proceeds and the capacity refusal (if any) arrives later at the store step. `rootOccupancyCwt` is the authority the store tools already use, so the preflight is behind the storage model rather than aligned with it.

## Gaps

- **HARV-02** (Medium): extend the harvest preflight to unit-aware capacity (cwt root stores via `rootOccupancyCwt`) or block lifting with the same `nextStorage`/enabling path.
