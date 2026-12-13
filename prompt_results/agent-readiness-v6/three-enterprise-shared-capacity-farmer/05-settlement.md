# Stage 5 - Settlement

Each enterprise's output must mint and settle once, shared costs must be allocated once, and NAV must hold all three asset buckets without double counting.

## Trace

- **Exposed.** Milk sale (`sell_livestock_product`), honey sale, flower/produce sale, and the common `sell_product`/`sell_direct` paths; finance reads `get_finance_status`.
- **Reachable.** Each product requires its inventory lot plus the enterprise's quality/gate prerequisites; the shared sale gate applies to animal products.
- **Executed.** Each enterprise writes its own product lot on production (milk units, honey kg, flower bunches) and removes it on sale with one ledger posting. Shared costs (generator fuel, cooler service, wages) post once to farm accounts (`utilities`, `repairs`, `labour`).
- **Effective.** Output settlement is state-derived (grades, tank temperature, cooler holding, buyer standing), not caller labels.
- **Observable.** Sale responses publish the price breakdown; enterprise status reports each enterprise separately.
- **Settled.** NAV sums each asset bucket once: livestock `valueCents`, apiary `valueCents`, structures (cooler) `structureNavBasisCents`, inventory lots at basis, cash and receivables. The forced-liquidation basis applies `FORCED_LIQUIDATION_HAIRCUTS` to the same buckets. No enterprise asset is counted in two buckets; shared cost debits reduce cash once.
- **Repeatable.** A second season repeats the same seams.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Milk output | `sell_livestock_product` | `sellLivestockProduct` | inventory removal | cash/receivables | [[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]] | source-verified |
| Honey output | sale path | honey handler | inventory removal | cash | [[src/farmbench/engine/apiary-quality.ts]] | source-verified |
| Flower output | sale path | lot sale | inventory removal | cash | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] | source-verified |
| Shared cost | Night/actions | fuel/cooler/wage handlers | - | utilities/repairs/labour | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] | source-verified |
| NAV buckets | `get_finance_status` | `computeNav` | - | one bucket per asset | [[src/farmbench/engine/scoring.ts#computeNav]] | source-verified |
| Liquidation | - | `forcedLiquidationBreakdown` | - | same buckets, haircuts | [[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]] | source-verified |

## Findings in this stage

- **TESC-01 (Medium):** no per-enterprise split of shared costs. Ledger entries carry no `enterpriseId`, and `WorkOrderState.enterpriseId` is only surfaced in observation, never consumed by ledger or scoring. Whole-farm NAV is correct, but an agent cannot compute which of the three enterprises earned its share of fuel, wear or labour.

## Result

**Partially functional.** Outputs and shared costs settle once and NAV buckets are distinct, but enterprise-level economics are not attributable. Not runtime-probed.
