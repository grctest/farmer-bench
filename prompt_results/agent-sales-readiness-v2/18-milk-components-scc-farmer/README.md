# Milk-components-SCC farmer audit

Lens: components, SCC tiers and cold-chain breaks decide saleable milk value.
Entity: dairy herd → bulk tank → milk product sale.

## Verdict

- **Overall: Fully functional.**
- **Technical support: Fully functional.** Every priced term the prompt lists
  (`milkComponentPricing`, `milkSettlementMultiplier`, `sccPriceAdjustmentCentsPerCwt`,
  `milkSpoilageShare`, `milkAndBlock`) has a live caller on the product-sale path, and caller
  prices/quality labels are rejected or ignored.
- **Economic result: Fully functional with minor calibration gaps.** Components and SCC move
  the settled amount; spoilage and tank dump reduce it; the grade string is a label over the
  same multiplier rather than a second discount.

No dispatcher probe was run; all claims are source-derived and marked not re-probed.

## Enhancement pass

- **Verdict:** original verdict Fully functional -> enhanced verdict Fully functional
  (unchanged; the Medium F18-5 was invalidated, which strengthens rather than weakens it).
- **Counts:** 4 confirmed / 0 corrected / 1 invalidated / 0 new.
- F18-1's scope now covers both hard-coded SCC limits (`registry-livestock-sales.ts:900` and
  `registry-livestock.ts:1663`). See [findings-and-fixes.md](findings-and-fixes.md) and
  [verification.md](verification.md).

## Stage documents

| Stage | File | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Component pricing | [stage-2-component-pricing.md](stage-2-component-pricing.md) | Functional |
| 3 SCC adjustment | [stage-3-scc-adjustment.md](stage-3-scc-adjustment.md) | Functional |
| 4 Milk grade | [stage-4-milk-grade.md](stage-4-milk-grade.md) | Functional (label) |
| 5 Spoilage | [stage-5-spoilage.md](stage-5-spoilage.md) | Functional |
| 6 Product sale | [stage-6-product-sale.md](stage-6-product-sale.md) | Functional |
| 7 Milk and block | [stage-7-milk-and-block.md](stage-7-milk-and-block.md) | Functional |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Functional (magnitude not probed) |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
