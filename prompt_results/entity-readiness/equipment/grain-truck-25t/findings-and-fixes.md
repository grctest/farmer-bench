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
- **Re-verified**: `roadHaulBurnL` still charges `chargedRoadKm(order) * rate * loads` and the destination table is explicitly one-way (`task-assignments.ts:282-296`, comment "one-way distances"); `chargedRoadKm` is progressed one-way distance (`machinery-system.ts:837-846`) (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written. The round-trip factor should apply only to elevator/buyer hauls, not to genuine one-way `transport_machine` moves.

---

## T25-F02 (Medium, scope corrected) - Payload/GVW/axle math uses a 56 lb/bu default for every crop

- **Severity**: Medium
- **Location**: `src/farmbench/engine/crop-haul.ts:405-416`.
- **What the prompt claims**: the truck respects 25 short tons, 80,000 lb GVW and the seasonal axle limit.
- **What current source does**: `loadLb = bushels * DEFAULT_BUSHEL_WEIGHT_LB` (56) regardless of crop, while the crop-quality module knows per-crop test weights (wheat ~60, corn 56, barley ~48).
- **Why it matters**: a wheat load is under-weighed by ~7%, so an overweight/GVW/axle breach can pass the gate - a compliance gap.
- **Exact fix**: read the crop's test weight (e.g. `publishedTestWeightBandForCrop`/`BUSHEL_WEIGHT_POUNDS`) from the lot instead of the 56 default.
- **Positive regression scenario**: a wheat load over the axle limit at 60 lb/bu is refused.
- **Negative regression scenario**: a corn load at 56 lb/bu behaves as today.
- **Re-verified / scope corrected (enhancement pass)**: the same fixed default is also used by
  the activation-time axle pre-check (`registry-work-order-activation.ts:590-594`), the
  scheduler's gross-weight math (`scheduler/index.ts:452`), the active-haul observation
  (`observe-views.ts:3006`) and the load-count helper `truckLoadsForBushels`
  (`elevator.ts:94-102`, which also hardcodes the 25-short-ton payload). `publishedTestWeightBandForCrop`
  exists (`crop-quality.ts:2612`) but is not consumed by any of these payload paths.
- **Improved fix**: thread one persisted `bushelWeightLb` (lot test weight, defaulting to the
  catalog value) through `haulLoadGate`, the activation axle check and `truckLoadsForBushels`,
  and pass the bound machine's catalog `payload_tons` to the load-count helper instead of the
  global 25-ton constant.
- **Additional regression scenarios**: a soybean load at 60 lb/bu gets one more truckload than
  the same bushels of corn; a smaller haul machine produces more loads (and therefore more
  distance fuel) than the 25-ton truck.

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
- **Re-verified**: `elevatorQueueWaitMinutes` (`storage-logistics.ts:745-751`) still has no caller; the live path is `elevatorQueueCost`/`elevatorQueueWaitHours` (`elevator.ts:173`, `:561`) consumed by `registry/logistics.ts:1069`, `markets-tool-sell-spot.ts:698-699` (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written.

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
- **Re-verified**: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), applied at
  `machinery-system.ts:449-451` (source-verified). Shared fleet-wide with the grain-header
  report's GH-05: one constant fix resolves both, so no per-entity change.
- **Fix assessment (enhancement pass)**: Valid as written; prefer correcting the prose.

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
- **Re-verified**: the attenuation `max(0.1, 1/(1 + exposureCount*0.25))` with no six-night cap
  is unchanged (`machinery-system.ts:2574-2593`) (source-verified). Shared fleet-wide with the
  grain-header report's GH-06.
- **Fix assessment (enhancement pass)**: Valid as written; one shared fix covers both entities.

## Prior-audit items re-checked

- truck-tank: **Resolved** - the catalog fuel stamp fills the 300 L tank (`registry/machinery.ts:1212`; starting fleet `scenario.ts:606-612`).
- config-obs: **Resolved** - status publishes `configure`/`installedOptions` (`registry/machinery.ts:784-785`).
- odom-drift: **Resolved** - `applyMachineOdometer` runs every tick (`machinery-system.ts:674`).
- dist-fuel and payload-weight: **Still open** (T25-F01, T25-F02).

## Enhancement pass summary

- T25-F01: Confirmed (Medium).
- T25-F02: Corrected (Medium retained; scope extended to four more 56 lb/bu sites and the fixed
  load-count payload).
- T25-F03: Confirmed (Low).
- T25-F04: Confirmed (Low; shared with GH-05).
- T25-F05: Confirmed (Low; shared with GH-06).
- Counts: confirmed 4 / corrected 1 / invalidated 0 / new 0.
- Rejected candidate (not a finding): `haulLoadGate` returns OK without an equipment catalog,
  but `lat.md/crop-operations.md` (line 33) documents that no-op as intentional legacy
  behaviour, so it was not added as a defect.
