# Stage 6 — Missed windows

Design intent: `community-welfare#Counterparty reputation` requires an expired booking to change buyer standing and terms.

**Status: night sweep is real; `sell_spot` has a caller-date seam. (source-verified)**

The authoritative path is `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:743`), live on the Night tick at `:325`. It filters `kind:'delivery'` items whose due day precedes the current day, lowers buyer standing by `deliveryWindowStandingDelta(daysLate)` (`engine/direct-channels.ts:199`), posts a `DELIVERY_WINDOW_MISSED` notice, records `delivery_miss:<buyer>` bushels in `programsState.funds`, and posts the `8c/bu` ledger penalty (`:788-805`); the booking is removed so the penalty is charged once.

**Finding (high, source-verified; shared with prompt 32 F-04):** `sell_spot` independently computes `missedWindow` from caller-supplied `deliveryDay`/`deliveryYearIndex` (`tools/registry/markets-tool-sell-spot.ts:707-720`) then lowers `counterpartyStanding[deliveryDest]` via `deliveryWindowStandingDelta(daysLate)` (`:729-750`) without consulting any persisted booking. A caller can send a past date on an otherwise on-time sale and degrade standing, which lowers the engine quote through `counterpartySalePriceCents` (`market-system.ts:1040-1061`) and `settledLotPriceCents` (`market-sale-paths.ts:230-244`). Fix: delete the `sell_spot` standing branch and rely on the night sweep; if a sale-time gate is needed, resolve the due day from `state.scheduled` by lot/destination instead of tool arguments.

Live chains: authoritative `createMarketSystem` night (`:325`) → `applyDeliveryWindowMisses` (`:743`) → ledger/funds; defective `sell_spot` args (`:707`) → standing (`:743-749`).
