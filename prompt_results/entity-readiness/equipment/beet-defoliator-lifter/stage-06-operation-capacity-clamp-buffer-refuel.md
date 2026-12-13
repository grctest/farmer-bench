# Stage 6: Operation, capacity, clamp buffer and refuel

Verdict: **Partial**, with finding **BEET-02** (full-clamp preflight covers bushel lots only).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `harvest_field` / `start_work_order`; storage tools for the clamp; `refuel`/`refuel_machine`. |
| Clamp buffer | Root-storage tools accept 10-30 day holds with `clampCondition`/`frostProtection` (`src/farmbench/tools/registry/storage.ts:2798`), refuse out-of-band holds (`INVALID_CLAMP_HOLD_DAYS`) and price protection once (`:278-370`). |
| Clamp capacity | `storageCapacityAvailable`, `rootOccupancyCwt` (`src/farmbench/engine/storage-logistics.ts:261`; `tools/registry/storage.ts:459`, `:763`, `:3005`). |
| Harvest preflight | `BIN_FULL` check (`src/farmbench/engine/crop-completion-harvest.ts:448-500`) computes `expectedLotBushels` only for bushel-unit stands or oilseeds with a bushel weight and sums only `capacityUnit === 'bu'` structures. A sugar-beet lift is neither, so the preflight is skipped. |
| Clamp holding decay | Night storage-quality pass: `clampCondition` multiplier (`crop-quality.ts:1440-1450`), `rootFrostExposureLossPct` (0.5%/sub-zero degree, cap 5%). |
| Fuel | 120¢/L + 15¢ delivery, 5%/2% bulk tiers, 5 L reserve at activation and work; dry tank pauses (`machinery-system.ts:598-608`). |
| Rate scaling | `machineWorkRateFactor` × attachment condition × `(1 − slip)`. |
| Capacity | 2.5 ac/h catalog literal (`registry-work-orders.ts:950-995`). |
| Partial field | Acreage-exact progress (`work-orders.ts:1142-1186`). |
| Persisted state | Lot clamp state/hold days, root store occupancy, order coverage, machine fuel. |
| Observation | Storage status, harvest summary, low-fuel notices. |
| Ledger / NAV | Lot mint at settlement; clamp protection cost posts once; diesel posts fuel/inventory. |
| Evidence class | source-verified. |

## Assessment

The clamp is a real, persisted buffer with a bounded hold and a priced frost protection that changes nightly quality. But the lift's storage preflight does not cover it: a beet lot is not a bushel lot and root stores are not `capacityUnit: 'bu'`, so a full clamp does not block or re-queue the lift. The capacity refusal, if any, arrives later at the store step, after the crop is out of the ground.

## Gaps

- **BEET-02** (Medium): make the harvest preflight unit-aware (root stores via `rootOccupancyCwt`) and return the same `nextStorage`/enabling path.
