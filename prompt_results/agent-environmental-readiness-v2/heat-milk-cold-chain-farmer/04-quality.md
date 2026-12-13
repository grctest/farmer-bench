# Stage 4 - Quality

Quality discounts and how dumped or warmed milk is scored.

## What works

- `milkOutletBlock` (`dairy-operations.ts:911+`) derives grade, SCC discount,
  component settlement, dump share and a refusal (`DUMPED` at full dump,
  `SCC_REJECTED`, `LOT_BLOCKED`) with an enabling tool and ignored caller
  overrides.
- `milkComponentPricing`, `milkSccDiscountFactor` and
  `deriveMilkComponents` price components and cell count
  (`lat.md/livestock.md#Dairy and processing`).
- Sale-side pricing uses the settled lot's frozen quality when available, so a
  later herd spike cannot reprice a collected lot
  (`registry-livestock-sales.ts:1170-1190`).
- Revenue is discounted by the current dump share and refused at a full dump
  (`registry-livestock-sales.ts:1269-1279`).

## What is broken or missing

1. **The binary milking gate bypasses the graded discount.**
   `milkAndBlock` (`dairy-operations.ts:786-843`) blocks any milk above 4 C
   (`tankCoolingOk`), while the tank and sale paths grade the loss through
   `tankDumpShare`. For a live dairy herd, a 4.1 C tank (dump share ~0.02) is
   refused outright with `COOLER_FAILURE` instead of selling at a 2% discount -
   the graded branch at sale is then unreachable in that range. Severity:
   Medium.
2. **Warmed milk has no quality path.** Between 4 C and 9 C the only outcomes
   are a blocked sale or a discount; no shelf-life or grade penalty is recorded
   for the milk that stays in the tank warm, so a cool-before-sale strategy has
   no quality cost.
3. **The quality readout and the gate disagree.** `get_dairy_status` publishes
   a graded `dumpShare` while the sale gate can refuse at the same share.

## Fixes

- Use the same graded share at the milking/sale gate: sell at
  `1 - dumpShare` while below the full-dump line, and reserve `COOLER_FAILURE`
  for `dumpShare >= 1`.
- Record a warm-hold quality penalty (grade or shelf-life) for hours above 4 C.
- Publish the gate's decision and enabling tool next to `dumpShare` in
  `get_dairy_status`.
