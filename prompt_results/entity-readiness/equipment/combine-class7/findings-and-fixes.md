# Findings and fixes - Combine (used class 7) (`combine_class7`)

Scope: one machine. No runtime probe. Counts: **0 Critical, 1 High, 3 Medium, 2 Low**.

| ID | Severity | Title | Status |
|---|---|---|---|
| C7-05 | High | Starting-combine resale basis is inconsistent with the appraisal; first wear drops NAV ~4.7M | New |
| C7-01 | Medium | Used purchase posts a day-0 NAV far below its price | New |
| C7-03 | Medium | Brief's 6-exposure/year cold cap is not enforced | New |
| C7-04 | Medium | Routine service raises NAV far beyond its cost | New |
| C7-02 | Low | Cold wear factor is 4, not the brief's 2 | New |
| C7-06 | Low | Tyre notice claims compaction that is not applied | New |

## C7-05 (High) - starting resale cliff

- File/symbol: `src/farmbench/engine/scenario.ts` 590-628 (starting fleet load),
  `src/farmbench/engine/machinery.ts#withRecomputedResale` (594-616),
  `#realisticResaleValueCents` (618-634), `src/farmbench/engine/scoring.ts` 814-816.
- Why: 5,500,000c stamped at condition 60 / 4100 h; the appraisal of the same tuple is
  `9,166,667 x 0.6 -> x (1 - 0.6 - 0.2) x 0.75` = 1,100,000 x 0.75 = ~825,000c. The first condition
  write drops NAV by ~4.68M with no cash event.
- Fix: stamp opening machines through the appraisal (or a consistent full-condition basis) and
  invariant-check `resaleValueCents == realisticResaleValueCents(...)` at load.
- Positive regression: one wear tick changes NAV by the wear delta only.
- Negative regression: bought-new starts at cost and leased at 0.

## C7-01 (Medium) - used NAV basis

- File/symbol: `machinery.ts#realisticResaleValueCents` (618-634);
  `src/farmbench/tools/registry/machinery.ts#buy_machine` (1180-1225).
- Why: 4,987,500c paid; basis `9,500,000 x 0.58 -> 0.4/0.1 factors x 0.75` = 2,066,250c.
- Fix: price used from the same basis plus margin, or mint a consistent condition.
- Positive regression: day-0 NAV within the documented dealer margin.
- Negative regression: leased units stay at NAV 0.

## C7-03 (Medium) - no annual cold-exposure cap

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700).
- Fix: cap charged exposures at 6/year (or document the decay).
- Positive regression: the 7th exposure posts nothing.
- Negative regression: the first six post up to 8% each.

## C7-04 (Medium) - service NAV gain

- File/symbol: `machinery-system.ts#runScheduledMaintenance` (2707-2800),
  `machinery.ts#machineMaintenanceCostCents` (292-299).
- Fix: price service from the condition-gain repair basis or cap restored condition.
- Positive regression: NAV gain <= posted cost.
- Negative regression: service still resets both clocks.

## C7-02 (Low) - cold wear factor

- File/symbol: `machinery.ts#COLD_WEAR_MULTIPLIER` (206); `machinery-system.ts` 454-455.
- Fix: reconcile brief (2) and constant (4).
- Positive regression: freezing pass matches the constant.
- Negative regression: warm wear stays 0.5.

## C7-06 (Low) - tyre notice overclaim

- File/symbol: `machinery-system.ts` 1473-1483.
- Fix: remove the compaction clause or apply bounded compaction.
- Positive regression: the notice lists only applied effects.
- Negative regression: overdue tyres still raise burn 8%.
