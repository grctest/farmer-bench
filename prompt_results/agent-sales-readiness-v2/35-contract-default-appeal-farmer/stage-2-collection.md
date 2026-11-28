# Stage 2 — Collection

Design intent: `finance#Ledger` requires a defaulted collection to post a reduced real receipt.

**Status: posts cash for scheduled collections; haircut lands upstream. (source-verified)**

`settleDueCollections` (`src/farmbench/engine/marketing-contracts.ts:310-358`) runs only in the evening phase (`:314`), selects `kind:'collection'` items with `amountCents > 0` whose due date has passed (`:315-323`), posts a `cash` debit / `marketing` credit for the full scheduled amount (`:327-335`), recomputes `finance.cashCents` (`:336-342`), removes the item and emits `COLLECTION_RECEIVED` (`:343-355`). It is live on the Night settlement call (`settleDueForwardContracts` invokes it at `:944`; that function is called at `engine/market-system.ts:322`).

For a deferred-pay buyer default, the haircut is applied upstream: `settleDueForwardContracts` computes `haircutCents = round(receivableCents × 0.5)` (`:776-784`), pays `receivableCents − haircutCents` into cash, debits `marketing` for the haircut and clears the receivable. With `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`), no `collection` item is created (`:851-871`).

**No posting defect** — the reduced receipt is real cash; the inert delay is stage 3.

Live chain: `createMarketSystem` (`market-system.ts:322`) → `settleDueForwardContracts` (`marketing-contracts.ts:754`) → haircut (`:781-784`) and `settleDueCollections` (`:944` → `:310`).
