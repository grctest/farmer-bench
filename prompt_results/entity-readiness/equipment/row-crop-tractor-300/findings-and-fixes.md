# Findings and fixes - Row-crop tractor (300 hp) (`row_crop_tractor_300`)

Scope: one machine. No runtime probe. Counts: **0 Critical, 0 High, 4 Medium, 4 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| RT3-01 | Medium | Used purchase posts a day-0 NAV far below its price | New |
| RT3-03 | Medium | Brief's 6-exposure/year cold cap is not enforced | New |
| RT3-04 | Medium | 30 kph governs switch travel only (F-EQ-03) | Retained |
| RT3-05 | Medium | Routine service raises NAV far beyond its cost | New |
| RT3-02 | Low | Cold wear factor is 4, not the brief's 2 | New |
| RT3-06 | Low | `storageCapacityAvailable` is not tractor capacity | New |
| RT3-07 | Low | Tyre notice claims compaction that is not applied | New |
| RT3-08 | Low | No advisory when a much smaller implement is paired | New |

## RT3-01 (Medium) - used NAV basis

- File/symbol: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (618-634),
  `src/farmbench/tools/registry/machinery.ts#buy_machine` (1180-1225).
- Why: 8,400,000c paid; basis `16,000,000 x 0.58 -> wear 0.4, age 0.1, haircut 0.25` = 3,480,000c.
- Fix: price used from the same basis plus margin, or mint a consistent condition.
- Positive regression: day-0 NAV within the documented dealer margin.
- Negative regression: leased units stay at NAV 0.

## RT3-03 (Medium) - no annual cold-exposure cap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700).
- Fix: cap charged exposures at 6/year (or document the decay).
- Positive regression: the 7th exposure posts nothing.
- Negative regression: the first six post up to 8% each.

## RT3-04 (Medium) - speed scope

- File/symbol: `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (843-860); use 975-984.
- Fix: use catalog speed in field time or publish the narrower scope.
- Positive regression: a 0.5 h switch at 30 kph charges 15 km.
- Negative regression: field duration stays implement-governed.

## RT3-05 (Medium) - service NAV gain

- File/symbol: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (2707-2800),
  `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` (292-299).
- Fix: price service from the condition-gain repair basis or cap restored condition.
- Positive regression: NAV gain <= posted cost.
- Negative regression: service still resets both clocks.

## RT3-02 (Low) - cold wear factor

- File/symbol: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (206).
- Fix: reconcile brief (2) and constant (4).
- Positive regression: freezing pass matches the constant.
- Negative regression: warm wear stays 0.5.

## RT3-06 (Low) - storage capacity

- File/symbol: `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780).
- Fix: correct the brief; no source change.
- Positive regression: a full bin reports 0.
- Negative regression: a tractor does not change stored-lot capacity.

## RT3-07 (Low) - tyre notice overclaim

- File/symbol: `src/farmbench/engine/machinery-system.ts` 1473-1483.
- Fix: remove the compaction clause or apply bounded compaction.
- Positive regression: the notice lists only applied effects.
- Negative regression: overdue tyres still raise burn 8%.

## RT3-08 (Low) - no over-power advisory

- File/symbol: `src/farmbench/engine/machinery.ts#checkMachineConfigure` (885-1000).
- Fix: add a non-blocking advisory when tractor power greatly exceeds implement requirement.
- Positive regression: a T1 implement on the 300-hp unit returns the advisory.
- Negative regression: a matching implement returns none and still binds.
