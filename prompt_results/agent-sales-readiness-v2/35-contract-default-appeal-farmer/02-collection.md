# Stage 2 — Collection

Question: does `settleDueCollections` post a reduced receipt when a buyer defaults?

## What works

- **source-verified** `settleDueCollections` (`src/farmbench/engine/marketing-contracts.ts:326`) runs in the evening phase, finds due `collection` scheduled items with positive amount, posts a balanced `cash` debit / `marketing` credit, removes the item and emits `COLLECTION_RECEIVED` (`:330-375`).
- **source-verified** The default branch in `settleDueForwardContracts` computes
  `haircutCents = round(receivable * BUYER_DEFAULT_HAIRCUT_PCT)` and pays `receivable - haircut`, then calls `settleDueCollections` (`marketing-contracts.ts:855-1016`).
- **source-verified** A collection is only scheduled when
  `recoverableCents = round(haircut * BUYER_DEFAULT_COLLECTION_RECOVERY_PCT) > 0` (`:920-945`).

## What is broken

- **source-verified** `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` is 0 (`marketing-contracts.ts:163`), so `recoverableCents` is always 0, no collection is ever booked, and `settleDueCollections` never receives a buyer-default collection. The reduced-receipt path is dead in practice: the haircut is a permanent write-off.
- **source-verified** The whole branch requires the marker from stage 4, which no writer sets.

Fix: either calibrate a positive recovery share (and keep the delay meaningful) or delete the collection-delay machinery and document the permanent 50% write-off.
