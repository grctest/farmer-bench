# Stage 4 — Blacklist

**Status: marker is written, persisted, and gates future offers.**

`buyerDefaultKey(contractId)` returns `buyer_default:<contractId>` (`src/farmbench/engine/marketing-contracts.ts:145-147`). It is written by settlement at `:1286-1290` for a shortfall default and consulted for a deferred buyer default at `:778-784`; `clearBuyerDefaultMarkers` uses it at `:300-306`. The blacklist is persisted in `extendedSystems.marketSalePaths.blacklistedBuyers` (`:883-887` and `:1266-1270`) and the default counter increments (`:882,1265`).

Gate effects: `settleDueForwardContracts` skips blacklisted buyers before assessing a shortfall (`:1017-1019`), and `buyerStandingBlock` rejects sales to blacklisted counterparties in `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:157-171`) and `settle_elevator` (`tools/registry/logistics.ts:1430-1443`). Observation via `get_market_standing` reports the list (`market-channels.ts:322-323`).

**No finding.** A default removes the buyer from future payable paths. Live-caller chain: `buyerDefaultKey` (`:145`) → `programsState.applications` (`:1286`) → `blacklistedBuyers` (`:883,1266`) → `buyerStandingBlock` in sale tools. Source-verified, not runtime-probed.
