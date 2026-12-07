# Findings and fixes - second grain truck

Severity ladder: Critical, High, Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Three Medium and two Low findings follow.

---

## S2-F01 - Parallelisation is bounded by shared crew, elevator queue and dryer

- **Severity**: Medium
- **Location**: `src/farmbench/engine/scheduler/capacity.ts:370-381` (`crew = 1 + employed`, `trucks = serviceableTrucks`); `src/farmbench/engine/scheduler/index.ts:518` (`boundTruckSlots`); `src/farmbench/engine/elevator.ts:173`; `src/farmbench/engine/drying.ts`.
- **What the prompt claims**: a second truck parallelises harvest hauling and earns its keep.
- **What current source does**: a second serviceable truck raises the `trucks` slot count, so two haul orders can be bound. But crew hours are unchanged by a truck, the elevator queue and the dryer are shared, and idle cost is charged against the buyer's net bid. A single-owner crew can serialise the two trucks.
- **Why it matters**: the extra capital may not earn its keep; the prompt explicitly says the claim is economic and must be tested against shared bottlenecks rather than assumed.
- **Exact fix**: no source change is necessarily needed - this is an economic outcome. Optionally publish a `driverCapacity` readout in `get_machinery_status` so the agent can see the crew-vs-truck-slot bound.
- **Positive regression scenario**: with a hired driver and a wet-corn bottleneck, the two-truck run delivers more bushels before harvest closes than the one-truck run.
- **Negative regression scenario**: with one owner and a full dryer, the second truck delivers no extra bushels.

---

## S2-F02 - Distance fuel charges one-way distance per load

- **Severity**: Medium
- **Location**: `src/farmbench/engine/machinery-system.ts:800-835`.
- **What the prompt claims**: distance fuel at 0.35 L/km (the prompt records dist-fuel as open).
- **What current source does**: `oneWay * 0.35 * loads * terrain`; the return leg is not charged. With two trucks every load's return trip is uncharged.
- **Why it matters**: fuel is under-stated by roughly half for dedicated hauls, which flatters the second truck's economics.
- **Exact fix**: charge the round trip in `roadHaulBurnL`.
- **Positive regression scenario**: a haul burns ~2x the one-way distance.
- **Negative regression scenario**: a one-way move is unchanged.

---

## S2-F03 - Payload/GVW/axle math uses a 56 lb/bu default

- **Severity**: Medium
- **Location**: `src/farmbench/engine/crop-haul.ts:405-416`.
- **What the prompt claims**: the truck respects 25 short tons, 80,000 lb GVW and the seasonal axle limit.
- **What current source does**: `loadLb = bushels * 56` for every crop.
- **Why it matters**: a heavier grain is under-weighed, so a compliance breach can pass both trucks.
- **Exact fix**: use the lot's crop test weight.
- **Positive regression scenario**: a wheat load over the axle limit is refused.
- **Negative regression scenario**: corn is unchanged at 56.

---

## S2-F04 - `elevatorQueueWaitMinutes` has no production caller

- **Severity**: Low
- **Location**: `src/farmbench/engine/storage-logistics.ts:745`.
- **What the prompt claims**: queue wait is a real time cost.
- **What current source does**: the live cost is `elevatorQueueCost` (`src/farmbench/engine/elevator.ts:173`); `elevatorQueueWaitMinutes` is unused.
- **Why it matters**: duplicate queue formulas can drift.
- **Exact fix**: delete it or route it to `elevatorQueueWaitHours`.
- **Positive regression scenario**: live queue wait unchanged.
- **Negative regression scenario**: no remaining reference.

---

## S2-F05 - Cold wear multiplier 4 and no hard 6-exposure cap

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **What the prompt claims**: cold `wearFactor` 2 vs warm 0.5; up to 8%/night for at most 6 exposures.
- **What current source does**: cold multiplier is 4, and the exposure loss decays with no cap at 6.
- **Why it matters**: the prompt's magnitudes drift from source.
- **Exact fix**: update the prompt text, or change the constants if the prompt is the intent.
- **Positive regression scenario**: a freezing pass reports multiplier 4.
- **Negative regression scenario**: a warm pass reports 0.5.

## Prior-audit items re-checked

- truck-tank, config-obs, odom-drift: **Resolved** for the shared truck code.
- dist-fuel and payload-weight: **Still open** (S2-F02, S2-F03).
- Parallelisation: **Economic, unproven** (S2-F01).
