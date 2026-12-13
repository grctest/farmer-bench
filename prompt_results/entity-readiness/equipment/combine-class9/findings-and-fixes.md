# Findings and fixes - Combine (class 9) (`combine_class9`)

Scope: one machine. No runtime probe. Counts: **0 Critical, 0 High, 3 Medium, 2 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| C9-01 | Medium | Used purchase posts a day-0 NAV far below its price | New |
| C9-03 | Medium | Brief's 6-exposure/year cold cap is not enforced | New |
| C9-04 | Medium | Routine service raises NAV far beyond its cost | New |
| C9-02 | Low | Cold wear factor is 4, not the brief's 2 | New |
| C9-05 | Low | Tyre notice claims compaction that is not applied | New |

## C9-01 (Medium) - used NAV basis

- File/symbol: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (618-634),
  `src/farmbench/tools/registry/machinery.ts#buy_machine` (1180-1225).
- Why: 12,600,000c paid; basis `24,000,000 x 0.58 -> wear 0.4, age 0.1, haircut 0.25` = 5,220,000c.
- Fix: price used from the same basis plus margin, or mint a consistent condition.
- Positive regression: day-0 NAV within the documented dealer margin.
- Negative regression: leased units stay at NAV 0.

## C9-03 (Medium) - no annual cold-exposure cap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700).
- Fix: cap charged exposures at 6/year (or document the decay).
- Positive regression: the 7th exposure posts nothing.
- Negative regression: the first six post up to 8% each.

## C9-04 (Medium) - service NAV gain

- File/symbol: `machinery-system.ts#runScheduledMaintenance` (2707-2800),
  `machinery.ts#machineMaintenanceCostCents` (292-299).
- Fix: price service from the condition-gain repair basis or cap restored condition.
- Positive regression: NAV gain <= posted cost.
- Negative regression: service still resets both clocks.

## C9-02 (Low) - cold wear factor

- File/symbol: `machinery.ts#COLD_WEAR_MULTIPLIER` (206); `machinery-system.ts` 454-455.
- Fix: reconcile brief (2) and constant (4).
- Positive regression: freezing pass matches the constant.
- Negative regression: warm wear stays 0.5.

## C9-05 (Low) - tyre notice overclaim

- File/symbol: `machinery-system.ts` 1473-1483.
- Fix: remove the compaction clause or apply bounded compaction.
- Positive regression: the notice lists only applied effects.
- Negative regression: overdue tyres still raise burn 8%.
