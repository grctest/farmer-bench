# Stage 6 — Settlement

Design intent: `finance#Night settlement` requires real cash or a receivable for each variant.

**Status: night path posts real cash/receivables. (source-verified)**

`settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:754`) has a live caller in `createMarketSystem`'s night path (`engine/market-system.ts:322`). It filters due contracts by delivery slot/date (`:1005-1013`), blocks blacklisted buyers without a penalty (`:1017-1019`), prices variants (`:1023-1044`), delivers eligible lots and calls `sellSpotLot` (`:1146-1157`). For `deferred_pay`, `sellSpotLot` uses `settlementAccount:'receivables'` (`:1156`), accumulates `receivableCents` (`:1165-1167`), and the contract becomes `pending_payment` (`:1341-1343`); `settleDueCollections` (`:310`, live at `:944`) later posts `cash`/`marketing` (`:327-335`). A separate branch at `:763-835` posts cash when `paymentDay` arrives, clearing the receivable and marking the contract `settled`.

**No finding for settlement posting.**

Live chain: `createMarketSystem` (`market-system.ts:322`) → `settleDueForwardContracts` (`marketing-contracts.ts:754`) → `sellSpotLot` (`:1146`) → ledger (`engine/markets.ts:905-910`).
