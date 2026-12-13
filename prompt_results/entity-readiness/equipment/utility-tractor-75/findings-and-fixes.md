# Findings and fixes - Utility tractor (75 hp) (`utility_tractor_75`)

Scope: one machine. No runtime probe. Counts: **0 Critical, 0 High, 4 Medium, 3 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| UT-01 | Medium | Used purchase posts a day-0 NAV far below its price | New |
| UT-03 | Medium | Brief's 6-exposure/year cold cap is not enforced | New |
| UT-04 | Medium | 30 kph governs switch travel only (F-EQ-03) | Retained |
| UT-05 | Medium | Routine service raises NAV far beyond its cost | New |
| UT-02 | Low | Cold wear factor is 4, not the brief's 2 | New |
| UT-06 | Low | `storageCapacityAvailable` is not tractor capacity | New |
| UT-07 | Low | Tyre notice claims compaction that is not applied | New |

## UT-01 (Medium) - used NAV basis

- File/symbol: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (618-634),
  `src/farmbench/tools/registry/machinery.ts#buy_machine` (1180-1225).
- Why: 1,470,000c paid; NAV basis `2,800,000 x 0.58 -> wear 0.4, age 0.1, haircut 0.25` = 609,000c.
- Fix: price used units from the same basis plus margin, or mint a consistent condition.
- Positive regression: day-0 NAV within the documented dealer margin of the price.
- Negative regression: leased units stay at NAV 0.

## UT-03 (Medium) - no annual cold-exposure cap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700).
- Fix: cap charged exposures at 6/year (or document the decay as the bound).
- Positive regression: the 7th exposure posts nothing.
- Negative regression: the first six post up to 8% each.

## UT-04 (Medium) - speed scope

- File/symbol: `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (843-860); switch use in
  `#checkMachineConfigure` (975-984).
- Fix: use catalog speed in field-work time or publish the narrower scope.
- Positive regression: a 0.5 h switch at 30 kph charges 15 km.
- Negative regression: field duration stays implement-governed.

## UT-05 (Medium) - service NAV gain

- File/symbol: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (2707-2800),
  `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` (292-299).
- Fix: price service from the condition-gain repair basis or cap the restored condition.
- Positive regression: NAV gain <= posted service cost.
- Negative regression: service still resets hour and odometer clocks.

## UT-02 (Low) - cold wear factor

- File/symbol: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (206);
  `machinery-system.ts` 454-455.
- Fix: reconcile the brief (2) with the exported constant (4).
- Positive regression: a freezing pass matches the documented constant.
- Negative regression: warm wear stays 0.5.

## UT-06 (Low) - storage capacity

- File/symbol: `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780).
- Fix: correct the brief; no source change.
- Positive regression: a full bin reports 0 available.
- Negative regression: a tractor does not change stored-lot capacity.

## UT-07 (Low) - tyre notice overclaim

- File/symbol: `src/farmbench/engine/machinery-system.ts` 1473-1483.
- Fix: remove the compaction clause or apply a bounded compaction effect.
- Positive regression: the notice lists only applied effects.
- Negative regression: overdue tyres still raise burn 8%.
