# Stage 7 — Settlement (fourteen-day receivable)

**Works (source-verified).** `settleDueProcessing` (`src/farmbench/engine/market-system.ts:862-871`) is called by the Night market sweep at `:324`. It selects scheduled items with `kind:'processing'` whose `dueYearIndex*365 + dueDay` has passed and calls `settleProcessingItems` (`:874-911`), which posts `debit cash / credit receivables` for `item.amountCents` (`:883-895`), refreshes `finance.cashCents` from the ledger (`:896-903`), and removes the item (`:905-908`). The module comment at `:857-860` records that the old dead-letter behaviour was fixed.

So the receivable converts to real cash on the scheduled day; this is the central mechanic of the lens and it is live.

**Broken / missing.** No settlement defect. The gap is that no committed scenario advances 14 days and asserts the cash delta (stage 8).

**Fix.** None in the engine.

Grounding: `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/finance-night.md`.
