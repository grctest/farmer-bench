# Findings and fixes - `grain_truck_25t`

No source, tests, catalogs, configuration or `lat.md/` were modified during this audit. Each finding carries an exact fix site and a positive/negative regression scenario.

## T25-F01 - Medium - Road-haul fuel charges one-way distance per load

- **Where**: `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (distance from `haulDistanceKmForDest(dest)` or `chargedRoadKm(order)`; multiplied by `truckLoadsForBushels`).
- **What**: a haul to the elevator pays a single outbound distance per load. The return leg of every load (empty or loaded back) is never burned, so a 2-load haul under-charges roughly one full return trip versus a round-trip model.
- **Why it matters**: fuel is a material haul cost and the under-charge biases hauling profitability upward; it is consistent with the prompt's "dist-fuel remains open" note.
- **Fix**: in `roadHaulBurnL`, use a round-trip distance basis (e.g. `2 * distanceKm` for a self-propelled truck, or a persisted `returnDistanceKm` on the order) and keep the same terrain uplift and load count. Document the basis next to `haulDistanceKmForDest`.
- **Regression**: positive - a one-load and a two-load haul to the same destination show fuel proportional to loads and to a round trip; negative - a `transport_machine` order with a caller-supplied distance still ignores the caller and uses the persisted destination table.

## T25-F02 - Medium - Payload, GVW and axle math use a 56 lb/bu default for every crop

- **Where**: `src/farmbench/engine/crop-haul.ts#haulLoadGate` (`DEFAULT_BUSHEL_WEIGHT_LB`), `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`, `src/farmbench/tools/registry-work-order-activation.ts` (axle check), `src/farmbench/engine/elevator.ts#truckCapacityBu`.
- **What**: all weight conversions use 56 lb/bu. Wheat (~60 lb/bu), corn (~56), soybeans (~60), barley (~48) differ, so a heavy grain can pass the 80,000 lb / 15,000 lb-per-axle gate while physically overweight, and a light grain is over-charged freight loads.
- **Fix**: thread the crop's published test weight (`src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` is the exported authority named in the prompt notes) into the gate and the load count; default only when the crop has no published band.
- **Regression**: positive - a wheat load of N bu at 60 lb/bu is refused at a lower bushel count than the same corn load; negative - an unknown crop still falls back to 56 lb/bu and does not throw.

## T25-F03 - Medium - Elevator queue idle cost is quoted but not posted on the haul path

- **Where**: `src/farmbench/tools/registry/logistics.ts` (`haul_load` computes `queueIdleCents` and returns it; `settle_elevator` uses the queue only for `DELIVERY_DEFERRED`), `src/farmbench/engine/elevator.ts#queueIdleCostCents`.
- **What**: the demurrage figure reaches the agent as data but no ledger entry charges it. Only `sell_spot` posts `queueIdleCostCents` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`).
- **Fix**: post the queue idle charge exactly once at settlement (or at haul booking) with a replay key derived from the work order, mirroring the spot-sale posting; keep the deferral gate.
- **Regression**: positive - a queued load's cash matches the quoted idle cost and a retry is `ALREADY_SETTLED` with no second charge; negative - a zero-queue load posts nothing and the existing freight line is unchanged.

## T25-F04 - Low - Cold-season wear multiplier is 4, not the prompt's 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (4), used in `src/farmbench/engine/machinery-system.ts` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`).
- **What**: the prompt's stage text says cold `wearFactor` 2 versus warm 0.5. Source is 4 versus 0.5.
- **Fix**: no code change if 4 is intended; update the prompt/`lat.md` wording (outside this audit's write scope). If 2 is intended, change the constant and re-check the wear cap.
- **Regression**: positive - a freezing pass wears 8x a warm pass; negative - a warm pass is unchanged at 0.5.

## T25-F05 - Low - No hard six-exposure annual cap on cold exposure

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (loss scaled by `Math.max(0.1, 1/(1 + exposureCount*0.25))`).
- **What**: exposure is attenuated, never capped at six per year; a machine left out can lose condition on every freezing night.
- **Fix**: gate the charge on `exposureCount < 6` per `yearIndex`, or document the attenuation as the intended replacement for a cap.
- **Regression**: positive - the seventh exposure in a year charges zero; negative - the first exposure still charges the full `machineColdExposureLossPct`.

## T25-F06 - Low - `applyMachineLayUp`'s request branch is unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`const automatic = true`).
- **What**: the `else if` branch that checks `layUpRequested` and notices `NOT_REQUESTED` can never run. The explicit tool lays up directly, so behaviour is covered, but the branch is dead code.
- **Fix**: make `automatic` a real ruleset/state predicate or delete the dead branch and its notice.
- **Regression**: positive - with automatic lay-up disabled, a requested machine is laid up and an unrequested one gets the notice; negative - default behaviour is unchanged.

## T25-F07 - Low - Truck capacity rounds up while the haul gate floors

- **Where**: `src/farmbench/engine/elevator.ts#truckCapacityBu` (`Math.round(50,000/56) = 893`), `src/farmbench/engine/crop-haul.ts#haulLoadGate` (`Math.floor(...) = 892`).
- **What**: freight load count uses 893 bu/load while the gate admits at most 892 bu; a 893 bu load is refused yet priced as one load elsewhere.
- **Fix**: use one shared capacity helper (floor) for both the gate and `truckLoadsForBushels`.
- **Regression**: positive - 893 bu is refused and never counted as a legal load; negative - 892 bu is accepted and priced as one load.
