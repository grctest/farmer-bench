# Findings and fixes - `grain_truck_second`

No source, tests, catalogs, configuration or `lat.md/` were modified. The second truck shares the grain-truck subsystem, so several findings are the same defect seen from the second unit.

## S25-F01 - Medium - Road-haul fuel charges one-way distance per load

- **Where**: `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`.
- **What**: distance is the one-way destination distance (`haulDistanceKmForDest`) times load count; the return leg is never burned. Two trucks double the under-charge.
- **Fix**: use a round-trip basis (2 x one-way, or a persisted return distance) while keeping terrain uplift and load count.
- **Regression**: positive - one- and two-load hauls show fuel proportional to loads and to a round trip; negative - caller-supplied distance is still ignored in favour of the destination table.

## S25-F02 - Medium - Payload/GVW/axle math uses 56 lb/bu for every crop

- **Where**: `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`; `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/engine/elevator.ts#truckCapacityBu`.
- **What**: heavy grain is under-weighed, so an overweight load can pass; light grain over-pays loads.
- **Fix**: thread `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` into the gate and load count.
- **Regression**: positive - wheat is refused at a lower bushel count than corn; negative - unknown crop falls back to 56 lb/bu without throwing.

## S25-F03 - Medium - Elevator queue idle is quoted but not posted

- **Where**: `src/farmbench/tools/registry/logistics.ts` (`haul_load` returns `queueIdleCents`; `settle_elevator` only defers), `src/farmbench/engine/elevator.ts#queueIdleCostCents`.
- **What**: only `sell_spot` posts the idle charge. Both trucks share the queue and neither pays the quoted wait.
- **Fix**: post the idle charge once per work order at settlement with a replay key, mirroring the spot-sale posting.
- **Regression**: positive - cash matches the quote and a retry is `ALREADY_SETTLED` with no second charge; negative - a zero-queue load posts nothing.

## S25-F04 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: update the prompt/lat wording if 4 is intended, or change the constant if 2 is.
- **Regression**: positive - a freezing pass wears 8x a warm pass; negative - warm wear stays 0.5.

## S25-F05 - Low - No hard six-exposure annual cap

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate on `exposureCount < 6` per year, or document attenuation as the intended design.
- **Regression**: positive - the seventh exposure charges zero; negative - the first still charges the full loss.

## S25-F06 - Low - `applyMachineLayUp` request branch is unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`const automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch and notice.
- **Regression**: positive - with automatic lay-up disabled, requested units lay up and unrequested ones notice; negative - default behaviour unchanged.

## S25-F07 - Low - Truck capacity rounding disagrees with the gate

- **Where**: `src/farmbench/engine/elevator.ts#truckCapacityBu` (893) vs `src/farmbench/engine/crop-haul.ts#haulLoadGate` (892).
- **Fix**: one shared floor-based capacity helper.
- **Regression**: positive - 893 bu is never priced as a legal load; negative - 892 bu is accepted as one load.
