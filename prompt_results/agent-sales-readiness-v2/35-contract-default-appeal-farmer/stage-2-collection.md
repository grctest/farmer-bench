# Stage 2 — Collection

**Status: posts cash for *scheduled* collections; the default haircut is applied upstream.**

`settleDueCollections` (`src/farmbench/engine/marketing-contracts.ts:310-358`) runs only on the `evening` phase (`:314`), selects `kind:'collection'` items whose `amountCents > 0` and whose due date has passed (`:315-323`), then posts a `cash` debit / `marketing` credit for the full scheduled amount (`:327-335`), recomputes `finance.cashCents` (`:336-342`), removes the item and emits `COLLECTION_RECEIVED` (`:343-355`). It is live on the same Night settlement call (`settleDueForwardContracts` invokes it at `:944`; that function is called from `engine/market-system.ts:322`).

For a buyer default on a deferred-pay contract, the haircut is **not** applied here. `settleDueForwardContracts` computes `haircutCents = round(receivableCents × 0.5)`, pays `receivableCents - haircutCents` into cash, debits `marketing` for the haircut and clears the receivable (`:776-835`). The haircut half is permanently written off because `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:157`), so no `collection` item is created (`:851-871`).

**No posting defect** — the reduced receipt is real cash. The stage-3 finding covers the inert delay constant. Live-caller chain: `createMarketSystem` (`market-system.ts:322`) → `settleDueForwardContracts` (`marketing-contracts.ts:754`) → haircut (`:781-784`) and `settleDueCollections` (`:944` → `:310`). Source-verified, not runtime-probed.
