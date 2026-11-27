# Stage 6 — Settlement

**Status: night path posts real cash or receivables for each variant.**

`settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:754-1373`) has a live caller in `createMarketSystem`'s night path (`src/farmbench/engine/market-system.ts:322`). It filters due contracts by `deliverySlot` and date (`:1005-1013`), blocks blacklisted buyers without assessing a penalty (`:1017-1019`), prices variants (`:1023-1044`), delivers eligible lots and calls `sellSpotLot` (`:1146-1157`). For `deferred_pay`, `sellSpotLot` uses `settlementAccount:'receivables'` (`:1156`) and accumulates `receivableCents` (`:1165-1167`); the contract becomes `pending_payment` (`:1341-1343`) and the receivable is later collected by `settleDueCollections` (`:944`, called on the same night path) which posts `cash`/`marketing` (`:327-335`).

`deferred_pay` payments are posted by a separate branch at `:763-835` when `paymentDay` arrives, posting cash, clearing the receivable and marking the contract `settled`.

**No finding for settlement posting.** Live-caller chain: `createMarketSystem` (`market-system.ts:322`) → `settleDueForwardContracts` (`marketing-contracts.ts:754`) → `sellSpotLot` (`:1146`) → ledger (`:905-910` in `markets.ts`). Source-verified, not runtime-probed.
