# Stages 3-4 - Depreciation and condition baseline

## Stage 3 - Depreciation
`AUCTION_AGE_DEPRECIATION_PER_YEAR`: does age actually reduce realized price at
settlement?

| Gate | Evidence | Class |
|---|---|---|
| Constant | `0.04`, floor factor `0.4` (`machinery.ts:1703-1705`) | source-verified |
| Auction use | `ageFactor = max(0.4, 1 - ageYears*0.04)` in `auctionRealisedGrossCents` (`machinery.ts:1855-1859`) | source-verified |
| Settlement use | settle calls `auctionRealisedGrossCents` (`machinery-auction.ts:199`) | source-verified |
| Direct sale use | `appraisalResaleCents` aging term `min(0.4, ageYears*0.05)` (`transaction-friction.ts:139`) | source-verified |
| Calibration status | comment says "provisional, pending M9 review" (`machinery.ts:1702`) | committed-artifact |

**Result: functional.** Age reduces both the auction hammer and the direct sale
quote. Note the direct-sale aging curve (5%/yr capped 0.4) differs from the
auction curve (4%/yr floored at 0.4), so the two outlets price age differently.

## Stage 4 - Condition baseline
`fullConditionValueCents` and `USED_MACHINE_CONDITION`: does the used baseline
stay stable as hours accrue?

| Gate | Evidence | Class |
|---|---|---|
| Stable basis | `assetFullConditionValueCents` returns the stamped basis, unaffected by hours (`machinery.ts:474-485`) | source-verified |
| Used arrival condition | `USED_MACHINE_CONDITION = 58` (`machinery.ts:639`) | source-verified |
| Applied on used purchase | `machinery.ts` registry `condition: used ? 58 : 100` (`tools/registry/machinery.ts:1154`), echoed at `:928,1167-1178` | source-verified |
| Resale is condition-scaled | `resaleValueAtCondition` = basis × condition/100 (`machinery.ts:488-500`) | source-verified |

**Result: fully functional.** The full-condition basis is stable while hours
accrue; the current resale falls with condition. `USED_MACHINE_CONDITION` is an
arrival stamp, not a cap.
