# Stage 3 — Capacity

Question: does `directCapacityRemaining` cap daily sales, with over-capacity attempts rejected?

## What works

- **source-verified** `directCapacityRemaining(capacity, soldToday) = max(0, capacity - soldToday)` (`direct-channels.ts:110-121`).
- **source-verified** The sale path reads the day's counters (`sameDay` check on `directSalesDay`/`directSalesYearIndex`), computes `soldToday` for the `channel:crop:unit` key, and refuses with `CAPACITY_EXCEEDED` reporting requested and remaining when the sale would exceed `channel.daily_capacity_units` (`market-channels.ts:935-960`).
- **source-verified** After a successful sale it writes `directSales[key] = soldToday + quantity` and the day stamp (`:1300-1320`), and the readout recomputes remaining (`:1145`).
- **source-verified** The logistics path also checks capacity before booking (`logistics.ts:422`).

## What is broken

- **source-verified** Capacity is checked and consumed non-atomically within the handler; two sales in the same call chain rely on each persisted write. Within the dispatcher each call is sequential, so it is safe, but there is no reservation for a pending order.
- **source-verified** A failed delivery still consumed capacity (the counter is written on the sale, not on fulfilment).

Fix: consume capacity at booking and release on miss, or document that capacity is per settled sale.
