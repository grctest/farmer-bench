# Stage 10 - Harvest, sale, cull and price by grade

## Verdict

**Fully functional** for the economic exit path, with one Low tool-surface finding (HB-10). Harvest creates a graded lot; every outlet enforces withdrawal/residue, grade and buyer channel; dispose writes off and sell_hive sells at book value.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=harvest`, `dispose_colony`, `sell_hive`; honey sold through `sell_product` | `harvestApiaryHoney`, `manageBeesCore` | source-verified |
| Reachable | Harvest requires evening, no prior harvest that day, a live colony with honey, extraction/storage capacity, a worker and cash for extraction labour; dispose/sell need a colony id | `harvestApiaryHoney`, `disposeColony`, `sellHiveColony` | source-verified |
| Executed - harvest | Consumes honey proportionally across harvested colonies, creates one inventory lot (`HNY-...`) at `lb * 500c * worstGradeMultiplier`, records a chain-audit row, posts `inventory` debit / `livestock_sales` credit and `labor` debit / `cash` credit | `harvestApiaryHoney` | source-verified |
| Effective - gates | Withdrawal on a honey-bearing colony is `LABEL_VIOLATION`; residue or an active lot hold blocks every honey outlet through `honeyTradeBlocked`; capacity-limited harvest is a successful partial harvest | `honeyTradeBlocked`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | source-verified |
| Effective - price | Sale price = base * lot grade * live hive grade * buyer-standing multiplier, capped by the 500 lb default channel; suspended standing blocks the sale | `registry-livestock-sales.ts` (`buyerChannelGate`, `honeyStateGrade`) | source-verified |
| Effective - cull | `dispose_colony` writes off `valueCents` to `losses` and removes the colony/seam; `sell_hive` posts cash for `valueCents`, refuses dead or distressed (<50 health) colonies and both refuse a colony reserved by an accepted contract (`CONTRACT_REVIEW_REQUIRED`) | `disposeColony`, `sellHiveColony` | source-verified |
| Asset, not revenue | The 25,000c hive value is a one-time acquisition cost booked to the `apiary` asset; value is recomputed from population/health/siting each tick and realized only by sale or write-off, never as repeated honey revenue | `manageBeesCore`, `createApiarySystem`, `sellHiveColony` | source-verified |
| Observable | Lot id, quantity, grade, multiplier, capacity, unharvested kg, labour and hold tick are returned; grade is reported by `manageBeesGrade`; alerts name withdrawal and smoke | `harvestApiaryHoney`, `apiaryAlerts` | source-verified |
| Durable | Lot grade/value/hold and colony harvest stamps persist; same-day retry is refused with the next day named | `harvestApiaryHoney` | source-verified |
| **Tool-surface drift** | `manage_bees` publishes no `inputSchema`; `sell_honey`/`sell`/`trade` run the honey gate then fall through to `VALIDATION_ERROR`; `harvest` ignores `sell: true` | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`, `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` | source-verified (HB-10) |

## Trace

Harvest is a genuine settlement, not a quote: it mutates honey, creates the lot, posts the ledger, stamps the day and writes the chain audit. Sale is the second settlement: it re-checks the same hold, re-grades from live state, applies standing and channel cap, and moves inventory to cash/receivables. Culling is the third: dispose is a loss, sell is a cash asset conversion, both retire the id through the high-water mark.

Too-early harvest shows up as unripe honey (high moisture -> lower grade) and too-late as smoke taint, residue or winter starvation; the engine models all three (moisture/purity, smoke taint, winter deficit).

## Findings

- **HB-10 (Low)** - permissive/no schema, dead sell aliases, ignored `sell` flag on harvest.
