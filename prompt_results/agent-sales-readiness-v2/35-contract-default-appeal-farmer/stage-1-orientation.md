# Stage 1 — Orientation

**Status: works via market reads and notices.**

`get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:311-330`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales` from `extendedSystems.marketSalePaths`. Contract state (including `status:'defaulted'`, `shortfallQuantity` and the `receipt`) is persisted on `market.contracts` (`engine/marketing-contracts.ts:1336-1363`). `settleDueForwardContracts` emits `NOTICE-BUYER-DEFAULT` (`:894-903`), `NOTICE-BUYER-DEFAULT-WRITEOFF` (`:916-927`) or `COLLECTION_PENDING` (`:904-915`), and `sell_spot`/`settle_elevator` expose buyer standing and blacklist gates (`tools/registry/markets-tool-sell-spot.ts:157-171`, `tools/registry/logistics.ts:1430-1443`).

`buildObservation` (`engine/observe.ts:2280`) does not include a due-collections slice; the agent must call `get_market_standing` and read notices.

**Finding (low, source-verified):** no single read surfaces "due collections + buyer reputation + default markers" together. Fix: add a `collections` slice to observation with `dueCents`, `dueDay`, `buyer`, `defaultMarker`, `blacklisted`, `standing` and `enablingTool:'appeal_contract_default'`.

Live-caller chain: `get_market_standing` (`market-channels.ts:311`) → `extendedSystems.marketSalePaths` written by `settleDueForwardContracts` (`marketing-contracts.ts:875-941`). Source-verified, not runtime-probed.
