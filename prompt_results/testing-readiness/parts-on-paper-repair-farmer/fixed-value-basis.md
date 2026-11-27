# Fixed value basis

**Verdict: GUARDED.** Repair quotes scale from a stable full-condition basis, so repeatedly repairing a low-condition machine cannot compound NAV from a falling book value.

## Design intent

[[lat.md/machinery-labor.md#Machinery wear]]: "Each machine now carries a stable `fullConditionValueCents` basis; resale value and repair quotes scale from that basis rather than from the current resale value, so repairing a low-condition machine cannot compound NAV." [[lat.md/enterprise-economics.md#Upkeep, insurance, and lending]] and [[lat.md/validity-evidence.md#Baselines]] note the regenerated reference removed the low-condition repair NAV compounding that had made one seed look profitable.

## Source trace (source-verified)

- `src/farmbench/engine/machinery.ts:378-392` `ValuedAsset` declares optional `fullConditionValueCents` / `fullResaleValueCents`; `assetFullConditionValueCents` returns the stamp when present, else `resaleValueCents * 100 / condition` (or the raw resale at condition 0).
- `src/farmbench/engine/machinery.ts:395` `fullConditionValueCents(machine)` delegates to that helper.
- `src/farmbench/engine/machinery.ts:855-867` `repairQuoteCents(resaleValueCents, conditionGainApplied, express)` computes `max(1, round(resaleValue × gain / 100))`, times `REPAIR_EXPRESS_MULTIPLIER` when express.
- `src/farmbench/engine/shop.ts:259-272` `appliedGain = min(20, max(0, 100 − condition))`; the quote is `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)` and is `0` when no gain is possible.
- `src/farmbench/engine/machinery.ts:360-366` `repairMachine` calls `withRecomputedResale(machine, condition + gain)`; `:453` `withRecomputedResale` is the only condition-write site; `:887-892` records that the readout matches the scored machinery bucket.
- `src/farmbench/engine/machinery.ts:875-884` `dealerRepairQuoteCents` deliberately uses the **current** resale basis (`resaleValueAtCondition`) for dealer work, not the full-condition basis — a separate path from the shop.
- `src/farmbench/engine/scoring.ts:549-552` the machinery NAV bucket sums `machine.resaleValueCents`; `:780` applies the 0.75 forced-liquidation haircut.

## Observed state changes / rejection codes (source-derived)

- A machine at condition 20 with a stamped full-condition basis of `V` is quoted from `V × gain / 100`, not from its discounted resale value; the NAV gain from restoring `gain` condition points is priced by `withRecomputedResale` against the same published basis. There is no increasing-value feedback loop in this path.
- A machine already at condition 100 gets `appliedGain = 0` and a zero quote (`shop.ts:270-272`), so a no-op repair cannot charge cash.
- No rejection code is emitted for the basis itself; it is a pure helper. Score effect: NAV machinery bucket moves once per condition change.

## Assessment

The fixed-basis guard holds for the shop path. The deliberate dealer-path difference is documented at `machinery.ts:869-873` and should not be read as a regression. `needs runtime confirmation` for concrete before/after NAV numbers on seed 1.
