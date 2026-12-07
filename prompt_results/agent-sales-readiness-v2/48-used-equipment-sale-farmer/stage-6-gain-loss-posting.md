# Stage 6 — Gain/loss posting

Trace the cash delta and any gain/loss entry; is the difference between book and resale booked?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Gross and net | `tools/registry/machinery.ts` (1495-1497), `auctionSettlement` | source-verified | Works |
| Gain | 1502, 1523-1531 (`other_income` credit) | source-verified | Works |
| Loss | 1503, 1532-1540 (`equipment_disposal_loss` debit) | source-verified | Works |
| Balance | cash debit + equipment credit + gain/loss | source-verified | Balanced |
| Asset removal | `equipment-acquisition.ts#sellMachine` (83-104) called at 1553 | source-verified | Works |

## Trace

`proceeds = netCents`; `bookValue = machineBookValueCents(...)`; `gain = max(0, proceeds-book)` and `loss = max(0, book-proceeds)`. The entries debit cash by proceeds, credit equipment by book, and credit `other_income` by gain or debit `equipment_disposal_loss` by loss, which balances in both directions. Then `sellMachine(..., { cashAlreadyPosted: true })` removes the machine without a second cash write.

## Agent view

- **Works:** the book-vs-resale difference is booked, once, and balanced.
- **Broken:** nothing.
- **Fix:** none.
