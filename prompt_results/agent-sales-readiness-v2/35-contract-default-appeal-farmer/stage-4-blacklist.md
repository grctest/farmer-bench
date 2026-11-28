# Stage 4 — Blacklist

Design intent: a default marker must remove the buyer from future offers.

**Status: marker written, persisted, and gates future offers. (source-verified)**

`buyerDefaultKey(contractId)` returns `buyer_default:<contractId>` (`src/farmbench/engine/marketing-contracts.ts:145`). It is written by settlement at `:1286-1290` for a shortfall default and consulted for a deferred buyer default at `:778-784`; `clearBuyerDefaultMarkers` uses it at `:300-306`. The blacklist is persisted in `extendedSystems.marketSalePaths.blacklistedBuyers` (`:883-887`, `:1266-1270`) with the default counter incremented (`:882,1265`).

Gate effects: `settleDueForwardContracts` skips blacklisted buyers before assessing shortfall (`:1017-1019`), and `buyerStandingBlock` rejects sales to blacklisted counterparties in `sell_spot` (`markets-tool-sell-spot.ts:157-171`) and `settle_elevator` (`logistics.ts:1430-1443`). `get_market_standing` reports the list (`market-channels.ts:322`).

**No finding.** A default removes the buyer from future payable paths.

Live chain: `buyerDefaultKey` (`:145`) → `programsState.applications` (`:1286`) → `blacklistedBuyers` (`:883,1266`) → `buyerStandingBlock` in sale tools.
