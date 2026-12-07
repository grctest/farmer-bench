# Findings and fixes - grain truck + trailer (25 short tons)

Severity ladder: Critical, High, Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Two Medium and three Low findings follow.

---

## T25-F01 - Distance fuel charges one-way distance per load

- **Severity**: Medium
- **Location**: `src/farmbench/engine/machinery-system.ts:800-835` (`roadHaulBurnL`), `:837-846` (`chargedRoadKm`).
- **What the prompt claims**: the truck burns 0.35 L/km from a 300 L tank (the prompt records dist-fuel as an open caveat).
- **What current source does**: `distanceKm` is the progressed one-way distance and `loads = truckLoadsForBushels(bushels)`, so the burn is `oneWay * 0.35 * loads * terrain`. The return leg is not charged.
- **Why it matters**: real hauls are round trips; fuel cost is under-stated by roughly half for a dedicated truck, which flatters truck profitability and any "second truck pays" comparison.
- **Exact fix**: in `roadHaulBurnL`, multiply by a round-trip factor (2) or charge the return leg when the order completes at the farm.
- **Positive regression scenario**: a single-load elevator haul burns ~2x one-way x 0.35 L.
- **Negative regression scenario**: a `transport_machine` move that is genuinely one-way is unchanged.

---

## T25-F02 - Payload/GVW/axle math uses a 56 lb/bu default for every crop

- **Severity**: Medium
- **Location**: `src/farmbench/engine/crop-haul.ts:405-416`.
- **What the prompt claims**: the truck respects 25 short tons, 80,000 lb GVW and the seasonal axle limit.
- **What current source does**: `loadLb = bushels * DEFAULT_BUSHEL_WEIGHT_LB` (56) regardless of crop, while the crop-quality module knows per-crop test weights (wheat ~60, corn 56, barley ~48).
- **Why it matters**: a wheat load is under-weighed by ~7%, so an overweight/GVW/axle breach can pass the gate - a compliance gap.
- **Exact fix**: read the crop's test weight (e.g. `publishedTestWeightBandForCrop`/`BUSHEL_WEIGHT_POUNDS`) from the lot instead of the 56 default.
- **Positive regression scenario**: a wheat load over the axle limit at 60 lb/bu is refused.
- **Negative regression scenario**: a corn load at 56 lb/bu behaves as today.

---

## T25-F03 - `elevatorQueueWaitMinutes` has no production caller

- **Severity**: Low
- **Location**: `src/farmbench/engine/storage-logistics.ts:745`.
- **What the prompt claims**: queue wait is a real time cost.
- **What current source does**: the live queue cost is `elevatorQueueCost`/`elevatorQueueWaitHours` in `src/farmbench/engine/elevator.ts:173,561` (consumed by the logistics and sell-spot tools). `elevatorQueueWaitMinutes` is a second, unused implementation.
- **Why it matters**: two queue formulas can drift; the dead one is a maintenance hazard.
- **Exact fix**: delete `elevatorQueueWaitMinutes` or route it to `elevatorQueueWaitHours`.
- **Positive regression scenario**: the live queue wait at the elevator is unchanged after deletion.
- **Negative regression scenario**: no remaining reference to the removed helper.

---

## T25-F04 - Cold-season wear multiplier is 4, not the prompt's 2

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451`.
- **What the prompt claims**: cold `wearFactor` 2 vs warm 0.5.
- **What current source does**: `(freezing ? 4 : 0.5) * (1 + fuelQualityUpliftPct)`.
- **Why it matters**: winter hauling wears eight times warm, not four.
- **Exact fix**: update the prompt text to `COLD_WEAR_MULTIPLIER` or change the constant.
- **Positive regression scenario**: a freezing haul reports multiplier 4.
- **Negative regression scenario**: a warm haul reports 0.5.

---

## T25-F05 - No hard 6-exposure annual cap on cold exposure

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **What the prompt claims**: up to 8%/night for at most 6 exposures a year.
- **What current source does**: a decaying multiplier with no cap at 6.
- **Why it matters**: an unstored truck loses more across a long winter than the prompt implies.
- **Exact fix**: clamp `coldExposureCount` at 6, or update the prompt.
- **Positive regression scenario**: the seventh freezing night charges nothing.
- **Negative regression scenario**: the first six charge as today.

## Prior-audit items re-checked

- truck-tank: **Resolved** - the catalog fuel stamp fills the 300 L tank (`registry/machinery.ts:1212`; starting fleet `scenario.ts:606-612`).
- config-obs: **Resolved** - status publishes `configure`/`installedOptions` (`registry/machinery.ts:784-785`).
- odom-drift: **Resolved** - `applyMachineOdometer` runs every tick (`machinery-system.ts:674`).
- dist-fuel and payload-weight: **Still open** (T25-F01, T25-F02).
