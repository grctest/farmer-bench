# Stage 1 — Orientation

Design intent: `community-welfare#Counterparty reputation` and `marketing-channels#Forward contracts and collections` require due collections, reputation and default markers to be visible.

**Status: works via market reads and notices. (source-verified)**

`get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:311`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales` from `extendedSystems.marketSalePaths`. Contract state (including `status:'defaulted'`, `shortfallQuantity`, receipt) is persisted on `market.contracts` (`engine/marketing-contracts.ts:1336-1363`). `settleDueForwardContracts` emits `NOTICE-BUYER-DEFAULT` (`:894-903`), `NOTICE-BUYER-DEFAULT-WRITEOFF` (`:916-927`) or `COLLECTION_PENDING` (`:904-915`), and `sell_spot`/`settle_elevator` expose standing/blacklist gates (`markets-tool-sell-spot.ts:157-171`, `logistics.ts:1430-1443`). `buildObservation` has no due-collections slice.

**Finding (low, source-verified):** no single read surfaces "due collections + reputation + default markers" together. Fix: add a `collections` observation slice with `dueCents`, `dueDay`, `buyer`, `defaultMarker`, `blacklisted`, `standing` and `enablingTool:'appeal_contract_default'`.

Live chain: `get_market_standing` (`market-channels.ts:311`) → `extendedSystems.marketSalePaths` written by `settleDueForwardContracts` (`marketing-contracts.ts:875-941`).
