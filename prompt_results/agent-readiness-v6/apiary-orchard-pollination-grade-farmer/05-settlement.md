# Stage 5 - Settlement

The fruit lot must grade and settle once at the state-derived value, the apiary fee must pay once, and NAV must hold both enterprises without a double credit.

## Trace

- **Exposed.** `harvest_perennial_block` / harvest completion for fruit lots, fruit sale outlets, and apiary contract settlement; `get_finance_status` reads NAV.
- **Reachable.** Harvest requires a bearing block and a serviceable flower cooler for flower crops; fruit lots require a buyer path. Apiary settlement requires an accepted contract whose window has ended on a Night.
- **Executed.** Harvest prices the lot from stand quality, pollination factor, yield losses and grade; the sale path applies `settledLotPriceCents` with the lot's persisted grade. Apiary settlement posts one once-keyed income/expense leg (`pollinationSettlementOnceKey`, net of the already-posted deposit).
- **Effective.** Fruit grade is read from the lot's settled grade, not a caller label; apiary fee factor is derived from delivered colonies, forage, coverage, fallout and contract risk. Both enterprises' revenues post to their own ledger memos.
- **Observable.** Settlement returns grade, quantity, value and price breakdown; apiary settlement returns `deliveryBasis`, `feeFactor` and `settlementNote`.
- **Settled.** NAV counts the orchard block structure/stand (perennial bucket), harvested inventory lots, apiary colony `valueCents`, honey inventory, cash and receivables once each; `computeNav` is the single authority and the forced-liquidation basis applies the same buckets with haircuts.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fruit lot | harvest | harvest completion | lot creation | inventory | cash/receivable at sale | [[src/farmbench/engine/crop-completion-harvest.ts]] | source-verified |
| Lot price | sale | `settledLotPriceCents` | - | lot grade | cash | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] | source-verified |
| Apiary fee | Night | `createApiarySystem` | contract settled | contracts | income/expense | [[src/farmbench/engine/bees.ts#createApiarySystem]] | source-verified |
| NAV | `get_finance_status` | `computeNav` | - | - | all buckets once | [[src/farmbench/engine/scoring.ts#computeNav]] | source-verified |

## Result

**Fully functional for settlement and NAV.** Each cash leg is once-keyed and each asset lives in one NAV bucket. Not runtime-probed.
