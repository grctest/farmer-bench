# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Products | `animals.json`: broiler products `meat-chicken`, `manure`; `meat-chicken` 130c/lb (`src/farmbench/catalog/data/products/livestock.json`) | source-verified |
| No daily accrual | `daily_product_units_per_head: 0`; the live-sale unit `live_sale_only` exists in `src/farmbench/engine/livestock-depth.ts` processing paths | source-verified |
| Live weight | `herd.avgWeightKg` grows by intake (`livestock-tick.ts#finalizeHerdTick`), capped by the species curve | source-verified |
| Processing grade | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` derives acceptance from persisted herd/carcass truth | source-verified |
| Sale settlement | `sell_product` / processing queue settle once through the ledger (`postLedgerEntry`) | source-verified |

## Trace

Grow-out raises `avgWeightKg`; no product units accrue; at sale the processing path grades from persisted weight/health, applies the catalog price, and posts cash once.

## Findings

None new. A heat-stressed or diseased batch cannot claim a premium grade because acceptance consumes herd state, not a caller label.
