# Findings and fixes - Row-crop tractor (150 hp) (`row_crop_tractor_150`)

Scope: one machine. No runtime probe. Counts: **0 Critical, 0 High, 4 Medium, 3 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| RT1-01 | Medium | Used purchase posts a day-0 NAV far below its price | New |
| RT1-03 | Medium | Brief's 6-exposure/year cold cap is not enforced | New |
| RT1-04 | Medium | 30 kph governs switch travel only (F-EQ-03) | Retained |
| RT1-05 | Medium | Routine service raises NAV far beyond its cost | New |
| RT1-02 | Low | Cold wear factor is 4, not the brief's 2 | New |
| RT1-06 | Low | `storageCapacityAvailable` is not tractor capacity | New |
| RT1-07 | Low | Tyre notice claims compaction that is not applied | New |

## RT1-01 (Medium) - used NAV basis

- File/symbol: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (618-634),
  `src/farmbench/tools/registry/machinery.ts#buy_machine` (1180-1225).
- Why: 3,675,000c paid; basis `7,000,000 x 0.58 -> wear 0.4, age 0.1, haircut 0.25` = 1,522,500c.
- Fix: price used from the same basis plus margin, or mint a consistent condition.
- Positive regression: day-0 NAV within the documented dealer margin of the price.
- Negative regression: leased units stay at NAV 0.

## RT1-03 (Medium) - no annual cold-exposure cap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700).
- Fix: cap charged exposures at 6/year (or document the decay).
- Positive regression: the 7th exposure posts nothing.
- Negative regression: the first six post up to 8% each.

## RT1-04 (Medium) - speed scope

- File/symbol: `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (843-860); use 975-984.
- Fix: use catalog speed in field time or publish the narrower scope.
- Positive regression: a 0.5 h switch at 30 kph charges 15 km.
- Negative regression: field duration stays implement-governed.

## RT1-05 (Medium) - service NAV gain

- File/symbol: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (2707-2800),
  `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` (292-299).
- Fix: price service from the condition-gain repair basis or cap restored condition.
- Positive regression: NAV gain <= posted service cost.
- Negative regression: service still resets hour and odometer clocks.

## RT1-02 (Low) - cold wear factor

- File/symbol: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (206);
  `machinery-system.ts` 454-455.
- Fix: reconcile brief (2) and constant (4).
- Positive regression: a freezing pass matches the documented constant.
- Negative regression: warm wear stays 0.5.

## RT1-06 (Low) - storage capacity

- File/symbol: `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780).
- Fix: correct the brief; no source change.
- Positive regression: a full bin reports 0 available.
- Negative regression: a tractor does not change stored-lot capacity.

## RT1-07 (Low) - tyre notice overclaim

- File/symbol: `src/farmbench/engine/machinery-system.ts` 1473-1483.
- Fix: remove the compaction clause or apply bounded compaction.
- Positive regression: the notice lists only applied effects.
- Negative regression: overdue tyres still raise burn 8%.
