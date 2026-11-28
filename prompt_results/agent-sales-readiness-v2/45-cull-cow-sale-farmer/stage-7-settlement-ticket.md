# Stage 7 — Settlement ticket

Cash, herd value, movement history and buyer standing all move in one balanced posting.

**Works `[SV][RP]`.** `sellLivestock` posts a balanced `cash` debit / `livestock_sales` credit at `registry-livestock.ts:2344-2363`, recomputes `finance.cashCents` from the ledger (`:2388-2391`), removes sold head and value (`:2364-2371`), appends a `sale` herd movement (`:2372-2382`) and calls `recordSaleReputation(state,'livestock_buyer',netRevenueCents)` (`:2384-2396`). Seed-1 probe showed cash +335 cents for 5 head, `herdValueRemovedCents:800`, and a 60→55 head change.

**Gap `[RP]`.** Transport mortality is not part of the herd mutation (stage 5), so the ticket's `transportMortalityHead` has no corresponding disposal or death row. The sale itself is balanced; the welfare consequence is not.

**Fix.** Fold mortality into the same write as described in stage 5 and expose the death/disposal id in the result data.
