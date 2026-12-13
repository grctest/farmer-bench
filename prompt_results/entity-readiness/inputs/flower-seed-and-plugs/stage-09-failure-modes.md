# Stage 9 - Failure modes and recovery

Every guard must reject specifically and non-destructively with a disclosed next enabling tool, and no path may mint inventory, double-post expense, or plant a crop without its seed.

**Verdict: Partial.**

## Evidence matrix

| Forced guard | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Unknown SKU | Pass | source-verified | `order_input` returns `UNKNOWN_ID` for an unknown product (`src/farmbench/tools/registry/inputs.ts:173-178`) |
| Insufficient cash | Pass | source-verified | `input-market.ts:796-804` returns `INSUFFICIENT_FUNDS` with required/available cents |
| Stock cap / supplier constraint | Pass | source-verified | `supplierConstrainedQuantity`/`inputAvailability` (`:675-693`); short fill reported (`:1015-1018`) |
| Deposit without delivery | Pass | source-verified | Order stays in `scheduled[]` and prepaid; `inputOrdersInTransitCents` reconciles (`:1140-1144`) |
| Cancelled order | Pass | source-verified | `cancelInputOrder` refunds and removes the schedule without minting a lot (`:395-475`); seed fee applies only to `seed-*`/`*_seed` (`:419-421`) |
| Wrong-crop lot | Pass | source-verified | `VALIDATION_ERROR` with `reason: seed lot is not <product> seed` (`src/farmbench/tools/registry-work-order-planting.ts:1137-1150`) |
| No seed at plant order | Pass | source-verified | `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` (`input-market.ts:1455-1467`) |
| Refuge/identity rejection | Pass | source-verified | `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` with enabling tool (`registry-work-order-planting.ts:1556-1598`) |
| Stale lot after planting | Pass | source-verified | `inputMarketSeedConsumption.workOrderIds` prevents a second consumption (`input-market.ts:1492-1502`) |
| Plug ordered, then plant order expects seed | **Fail to disclose** | source-verified | The plug order succeeds and the later plant gate asks for `seed-cut_flowers` with no link to the plug lot (`input-market.ts:1371-1390`) |
| No crop planted without seed | Pass | source-verified | `requireSeedInventoryForPlantOrder` runs before activation (`registry-work-order-planting.ts:1552-1555`) |

## Full trace

- **Public tool:** `order_input`, `cancel_input_order`, `plant_field`.
- **Handler:** as above.
- **Mutation:** none on rejection; see stage 4 for the success paths.
- **Night caller:** scheduler/dispatcher guard chain (`src/farmbench/runner/dispatcher.ts#invokeToolCore`).
- **Observation:** specific codes and enabling tools in each rejection.
- **Ledger effect:** none on rejection.
- **Source symbols:** `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, `cancelInputOrder`, `refugeOrderGate`.
- **Evidence class:** source-verified.

## Analysis

The guards are specific and non-destructive, and the work-order id consumption key closes the double-expense path. The plug is the one failure the system does not convert into a clear rejection: the mistake is made upstream (buying a plug), and the later error talks about a different product without naming the plug as the cause.

## Stage findings

- **FLW-01 (High):** the plug mistake surfaces as a generic seed shortage.
- **FLW-04 (Low):** plug cancellation is treated as a non-seed order.
