# Findings and fixes - Self-propelled sprayer (`sprayer_self_propelled`)

Scope: one machine. No runtime probe. Counts: **0 Critical, 0 High, 5 Medium, 4 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| SP-01 | Medium | Used purchase posts a day-0 NAV far below its price | New |
| SP-03 | Medium | Brief's 6-exposure/year cold cap is not enforced | New |
| SP-04 | Medium | Switch-trip speed only; field speed not a catalog authority (F-EQ-03) | Retained |
| SP-05 | Medium | RTK overlap: overlap waste is zero whenever RTK is installed | Retained |
| SP-08 | Medium | Routine service raises NAV far beyond its cost | New |
| SP-02 | Low | Cold wear factor is 4, not the brief's 2 | New |
| SP-06 | Low | `storageCapacityAvailable` is not sprayer capacity | New |
| SP-07 | Low | Tyre notice claims compaction that is not applied | New |
| SP-10 | Low | Over-application posts cash waste but does not draw extra chemical inventory | New |

## SP-01 (Medium) - used NAV basis

- File/symbol: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (618-634),
  `src/farmbench/tools/registry/machinery.ts#buy_machine` (1180-1225).
- Why: 7,350,000c paid; basis `14,000,000 x 0.58 -> wear 0.4, age 0.1, haircut 0.25` = 3,045,000c.
- Fix: price used from the same basis plus margin, or mint a consistent condition.
- Positive regression: day-0 NAV within the documented dealer margin.
- Negative regression: leased units stay at NAV 0.

## SP-03 (Medium) - no annual cold-exposure cap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700).
- Fix: cap charged exposures at 6/year (or document the decay).
- Positive regression: the 7th exposure posts nothing.
- Negative regression: the first six post up to 8% each.

## SP-04 (Medium) - speed scope

- File/symbol: `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (843-860),
  `#FALLBACK_TRAVEL_SPEED_KMH` (835).
- Fix: publish a field speed or document the switch-only scope.
- Positive regression: a switch trip charges `hours x 8 km`.
- Negative regression: field duration stays geometry-governed.

## SP-05 (Medium) - RTK overlap

- File/symbol: `src/farmbench/engine/calibration.ts#overlapWastePct` (359-362), consumed at
  `src/farmbench/engine/machinery-system.ts` 1286-1291.
- Fix: derive overlap from persisted guidance/pass geometry, or document RTK as eliminating it.
- Positive regression: an overdue sprayer without RTK posts overlap waste.
- Negative regression: a calibrated sprayer with RTK posts none.

## SP-08 (Medium) - service NAV gain

- File/symbol: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (2707-2800),
  `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` (292-299).
- Fix: price service from the condition-gain repair basis or cap restored condition.
- Positive regression: NAV gain <= posted cost.
- Negative regression: service still resets both clocks.

## SP-02 (Low) - cold wear factor

- File/symbol: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (206).
- Fix: reconcile brief (2) and constant (4).
- Positive regression: freezing pass matches the constant.
- Negative regression: warm wear stays 0.5.

## SP-06 (Low) - storage capacity

- File/symbol: `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780).
- Fix: correct the brief; no source change.
- Positive regression: a full bin reports 0.
- Negative regression: a sprayer does not change stored-lot capacity.

## SP-07 (Low) - tyre notice overclaim

- File/symbol: `src/farmbench/engine/machinery-system.ts` 1473-1483.
- Fix: remove the compaction clause or apply bounded compaction.
- Positive regression: the notice lists only applied effects.
- Negative regression: overdue tyres still raise burn 8%.

## SP-10 (Low) - over-application inventory gap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1281-1330).
- Fix: draw the extra litres from the product lot, or document the cash-only model.
- Positive regression: an overdue pass reduces the lot by `rate + extraL`.
- Negative regression: a calibrated pass consumes only the planned litres.
