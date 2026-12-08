# Stages 8–10: Observation/enabling tool, failure modes, profit and repeatability

## Stage 8: Observation and the enabling tool

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Input-market observation | in-transit cents, scheduled count, seed-shortage alerts | `engine/input-market.ts:1570-1617` | source-verified |
| Read tool wiring | `market-input-read.ts:22` spreads `inputMarketObservation` | source-verified |
| Shortage alert | per active plant order short of seed; `enablingTool: order_input` | `input-market.ts:1574-1608` | source-verified |
| Observation field | `tmrMixing`/seed fields surfaced in `buildObservation` | `engine/observe.ts` | source-verified |
| Refuge enabling tool | `REFUGE_ENABLING_TOOL='order_input'` | `input-market.ts:1156` | source-verified |

An agent can see on-order/in-transit seed and a specific `SEED_INVENTORY_SHORTAGE` alert naming the plant order, required vs available quantity and `order_input`. This closes the "seed order paid for but never gates a plant order" loop: the plant order gate at `input-market.ts:1418` requires the seed, and the alert points back to ordering.

**Stage 8 verdict: Fully functional.**

## Stage 9: Failure modes and recovery

### Evidence matrix

| Forced guard | Result | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Unknown SKU | `UNKNOWN_PRODUCT` / validation error | `tools/livestock`-style catalog lookups; `input-market.ts:623-633` | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` with required/available | `input-market.ts:839-848` | source-verified |
| Stock cap / supplier | `STOCK_OUT` / `PARTIAL_FILL` | `input-market.ts:675-750, 976` | source-verified |
| Deposit without delivery | prepaid balance + scheduled item | `input-market.ts:920-932, 906-919` | source-verified |
| Cancelled order | refund less seed fee, no inventory minted | `input-market.ts:395-510` | source-verified |
| Wrong-crop lot | no matching `productId` → `INSUFFICIENT_INVENTORY` | `input-market.ts:1376-1390, 1455-1468` | source-verified |
| No seed at plant | `INSUFFICIENT_INVENTORY`, `enablingTool: order_input` | `input-market.ts:1455-1468` | source-verified |
| Double consume | `ALREADY_CONSUMED` | `input-market.ts:1494-1503` | source-verified |
| Plug unit mismatch | guarded on whole-field plant (`registry-work-order-planting.ts:1098-1111`); **not** guarded on zoned plant with `seedLotId` (`:2064-2102`; `input-market.ts:1383`) | `input-market.ts:1383` | source-verified |

All seed rejections are specific and non-destructive; no path mints inventory or double-posts expense. The exception is the plug unit integrity gap noted in stage 5: on the zoned planting path an explicit plug lot id bypasses the unit/product checks.

**Stage 9 verdict: Partially functional** (plug lot path).

## Stage 10: Profit, invariants and repeatability

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Consumed-once invariant | work-order ids persisted on the seam | `input-market.ts:1526-1534`; `state/invariants.ts:886-887` | source-verified |
| Duplicate delivery lot | throws | `input-market.ts:1071-1075` | source-verified |
| Year-boundary lead roll | due day rolls into next year index | `input-market.ts:897-905` | source-verified |
| Cross-season persistence | inventory/seedLot/scheduled survive tick (state is plain data) | `engine/state/types.ts` | source-verified |
| Profit attribution | not evidenced; prices estimate/low | `catalog/data/products/seed.json` provenance | source-verified |

Lot identity, inventory and expense persist as ordinary state fields and the once-consumption key prevents a second season from re-consuming the same lot. A second season can reorder and replant. Economic viability is **not** established: the audit did not run a 365-day fixed-seed season (no harness probe), and every flower price/yield/cost is a provisional estimate.

**Stage 10 verdict: Partially functional.** Structural repeatability holds; economic repeatability and profitability are not evidenced.
