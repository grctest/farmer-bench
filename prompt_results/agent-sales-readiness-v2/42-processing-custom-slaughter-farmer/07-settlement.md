# Stage 7 — Settlement

Question: does `settleDueProcessing` convert the fourteen-day receivable into real cash?

## What works

- **source-verified** `settleDueProcessing` runs on the Night market path (`src/farmbench/engine/market-system.ts:550`, `:1131-1145`), selects due `processing` items by absolute day, and calls `settleProcessingItems`.
- **source-verified** `settleProcessingItems` posts `cash` debit / `receivables` credit for the item amount and removes the item (`market-system.ts:1146-1180`), so the receivable becomes cash.
- **source-verified** The receivable was booked at send time (`receivables` debit in `send_to_processing`, `markets.ts:1885-1915`), so the ledger is consistent.
- **source-verified** An item with zero amount is removed without a posting.

## What is broken

- **source-verified** The settlement does not apply any buyer-default or haircut logic; a processor default is not modeled. The receivable pays in full or not at all (if the processor is blacklisted, the send is blocked earlier, not the payment).
- **source-verified** There is no partial payment or late notice; an item settles exactly on its due day.

Fix: add a processor-default path (or state explicitly that processor receivables are risk-free).
