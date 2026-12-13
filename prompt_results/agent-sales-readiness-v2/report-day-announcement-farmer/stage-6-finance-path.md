# Stage 6 - Finance path

Question: does `createFinanceSystem` settle the announcement-driven price change into a real cash or receivable effect?

## Verdict

Functional by design: the finance system applies the report step to the persisted market, and the value is realized through the engine-quoted sale path, not by an automatic cash posting. No ledger entry is created by the announcement itself.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Finance system calls the report step | `finance-system.ts:199` | source-verified | Pass |
| Price mutation | `market-rhythm.ts:217-237` writes `market.pricesCents`/`basePricesCents` | source-verified | Pass |
| Cash/receivable posting at the report | None - no `postLedgerEntry` in `advanceMarketRhythmOnce` | source-verified | Not a cash event by design |
| Value reaches cash through sale | `sell_spot`/`settle_elevator` quote the persisted market (`markets.ts#spotQuoteForLot`) and post the ledger | source-verified | Pass |
| Value reaches NAV | Inventory is marked at the quote through `scoring.ts#computeNav` | source-verified | Pass |
| Buyer standing | `recordSaleReputation` on a sale, not on the announcement | source-verified | Pass (indirect) |
| Notice has an enabling tool | `MARKET_REPORT` maps to `get_input_market` through `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (line 3836) | source-verified | Pass |
| Notice names affected crops / sale tool | Message is only `Scheduled <id> moved prices <bps> bps` (256-263) | source-verified | **Gap - F02-5** |

## Trace

The report step is a price event, not a cash event: `advanceMarketRhythmNight` rewrites the market object and appends a notice, and the Night composer posts nothing for it. The agent captures the announcement by selling later at the engine quote - spot, elevator or a contract - which is where cash, receivables and standing move. The notice resolves `get_input_market` as its enabling tool, but it does not say which crops moved or point at `sell_spot`, so the agent must re-read the board to act on it.

## Findings

- **F02-5 (Low)** - realization depends on a separate sale and the notice does not name the affected crops or the sale tool. See [findings-and-fixes.md](./findings-and-fixes.md#f02-5).
